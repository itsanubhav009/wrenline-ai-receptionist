import { z } from "zod"
import { anthropicEnabled, anthropicReply } from "@/lib/server/anthropic"
import { scriptedReply } from "@/lib/server/scripted"
import { clientIp, limited } from "@/lib/server/rate-limit"

const schema = z.object({
  turns: z.array(z.object({ role: z.enum(["caller", "agent"]), text: z.string().max(1200) })).max(40),
  today: z.iso.date(),
})

/**
 * One turn of the receptionist conversation.
 * With ANTHROPIC_API_KEY set this is Claude with the practice's tools; without it the scripted
 * engine answers using the same tools and the same safety rules, so the demo always works.
 */
export async function POST(req: Request) {
  if (limited(`rx:${clientIp(req)}`, 60, 60 * 60_000)) return Response.json({ error: "Too many messages. Please try again later." }, { status: 429 })
  let body: unknown
  try { body = await req.json() } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }) }
  const parsed = schema.safeParse(body)
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 422 })
  const { turns, today } = parsed.data

  if (anthropicEnabled()) {
    try {
      const reply = await anthropicReply(turns, today)
      return Response.json({ ...reply, mode: "live" })
    } catch (e) {
      // A model failure must not take the phone line down: fall back to the scripted engine.
      const reply = scriptedReply(turns, today)
      return Response.json({ ...reply, mode: "fallback", note: e instanceof Error ? e.message.slice(0, 120) : "model error" })
    }
  }
  return Response.json({ ...scriptedReply(turns, today), mode: "demo" })
}
