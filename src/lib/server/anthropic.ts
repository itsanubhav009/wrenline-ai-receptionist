import "server-only"
import Anthropic from "@anthropic-ai/sdk"
import { ADVICE_REPLY, EMERGENCY_REPLY, checkEmergency } from "@/lib/safety"
import { runTool, systemPrompt, toolDefinitions } from "./tools"
import type { Reply } from "./scripted"

/**
 * The real receptionist: Claude with the practice's tools.
 * On only when ANTHROPIC_API_KEY is set; otherwise the scripted engine answers.
 * Safety is enforced here, not left to the prompt: an emergency phrase short-circuits the
 * model entirely, so no generation can override it.
 */
export const anthropicEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY)

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5"
const MAX_TOOL_ROUNDS = 4

export async function anthropicReply(history: { role: "caller" | "agent"; text: string }[], today: string): Promise<Reply> {
  const lastCaller = [...history].reverse().find((h) => h.role === "caller")?.text ?? ""
  const emergency = checkEmergency(lastCaller)
  if (emergency) {
    const r = runTool("take_message", { reason: `EMERGENCY: ${emergency.label}. Caller told to ring 999.`, urgency: "urgent" }, today)
    return { text: EMERGENCY_REPLY, toolCalls: [{ name: "take_message", input: { urgency: "urgent" }, result: r.summary }], outcome: "emergency" }
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  const messages: Anthropic.MessageParam[] = history.map((h) => ({
    role: h.role === "caller" ? ("user" as const) : ("assistant" as const),
    content: h.text,
  }))

  const calls: Reply["toolCalls"] = []
  let outcome: string | undefined
  let booking: Record<string, unknown> | undefined

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 400,
      system: systemPrompt(today),
      tools: toolDefinitions,
      messages,
    })

    const toolUses = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use")
    if (!toolUses.length) {
      const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join(" ").trim()
      return { text: text || ADVICE_REPLY, toolCalls: calls, outcome, booking }
    }

    messages.push({ role: "assistant", content: res.content })
    const results: Anthropic.ToolResultBlockParam[] = []
    for (const use of toolUses) {
      const out = runTool(use.name, (use.input ?? {}) as Record<string, unknown>, today)
      calls.push({ name: use.name, input: (use.input ?? {}) as Record<string, unknown>, result: out.summary })
      if (use.name === "book" && out.ok) { outcome = "booked"; booking = out.data as Record<string, unknown> }
      if (use.name === "reschedule" && out.ok) { outcome = "rescheduled"; booking = out.data as Record<string, unknown> }
      if (use.name === "take_message" && out.ok && !outcome) outcome = "escalated"
      if (use.name === "faq" && out.ok && !outcome) outcome = "answered"
      results.push({ type: "tool_result", tool_use_id: use.id, content: out.summary, is_error: !out.ok })
    }
    messages.push({ role: "user", content: results })
  }

  return { text: "Let me take a message and have someone ring you straight back.", toolCalls: calls, outcome: outcome ?? "escalated", booking }
}
