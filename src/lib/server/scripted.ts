import "server-only"
import { serviceById, services } from "@/lib/knowledge"
import { ADVICE_REPLY, EMERGENCY_REPLY, checkEmergency, isAdviceRequest } from "@/lib/safety"
import { describeSlot, findSlots } from "@/lib/slots"
import { runTool, searchFaqs } from "./tools"

/**
 * Demo receptionist: the same tools and the same safety rules, driven by rules instead of a model.
 * This is what answers when ANTHROPIC_API_KEY is not set, so the live demo always works.
 * It is deliberately simple and says so in the UI; the real thing is the Anthropic path.
 */
export type Reply = { text: string; toolCalls: { name: string; input: Record<string, unknown>; result: string }[]; outcome?: string; booking?: Record<string, unknown> }

type State = { pendingService?: string; offered?: { date: string; time: string }[]; name?: string; phone?: string }

function guessService(text: string): string {
  const t = text.toLowerCase()
  if (/\b(emergency|urgent|pain|toothache|aching|broke|chipped|swollen)\b/.test(t)) return "s-emergency"
  if (/\bhygien|\bclean|\bscale and polish\b/.test(t)) return "s-hygiene"
  if (/\bfilling\b|\bcavity\b|\bdecay\b/.test(t)) return "s-filling"
  if (/\bnew patient\b|\bregister\b|\bjoin\b/.test(t)) return "s-new"
  return "s-exam"
}

const TIME_RE = /\b(\d{1,2})[:.]?(\d{2})\b/
const ACCEPT_RE = /\b(yes|yeah|yep|sure|ok|okay|that works|go ahead|book it|perfect|sounds good|please do|first one|the first)\b/i

export function scriptedReply(history: { role: "caller" | "agent"; text: string }[], today: string): Reply {
  const last = [...history].reverse().find((h) => h.role === "caller")?.text ?? ""
  const calls: Reply["toolCalls"] = []

  const emergency = checkEmergency(last)
  if (emergency) {
    const r = runTool("take_message", { reason: `EMERGENCY: ${emergency.label}. Caller told to ring 999.`, urgency: "urgent" }, today)
    calls.push({ name: "take_message", input: { urgency: "urgent" }, result: r.summary })
    return { text: EMERGENCY_REPLY, toolCalls: calls, outcome: "emergency" }
  }

  if (isAdviceRequest(last)) {
    const r = runTool("take_message", { reason: `Clinical question: "${last}". Call back requested.`, urgency: "same-day" }, today)
    calls.push({ name: "take_message", input: { urgency: "same-day" }, result: r.summary })
    return { text: ADVICE_REPLY, toolCalls: calls, outcome: "escalated" }
  }

  // Rebuild the shallow state from what the agent has already said.
  const state: State = {}
  for (const h of history) {
    if (h.role === "agent") {
      const m = h.text.match(/\[service:([a-z-]+)\]/)
      if (m) state.pendingService = m[1]
    }
  }
  const agentOfferedSlots = [...history].reverse().find((h) => h.role === "agent" && /\bat \d{2}:\d{2}\b/.test(h.text))

  // Accepting an offered slot.
  if (agentOfferedSlots && (ACCEPT_RE.test(last) || TIME_RE.test(last))) {
    const service = state.pendingService ?? guessService(history.map((h) => h.text).join(" "))
    const slots = findSlots(today, service, 4)
    const wanted = last.match(TIME_RE)
    const picked = wanted ? slots.find((s) => s.time.startsWith(wanted[1].padStart(2, "0"))) ?? slots[0] : slots[0]
    if (!picked) return { text: "I'm afraid I haven't got anything free in the next three weeks. Shall I take a message for the team?", toolCalls: calls }

    const nameMatch = last.match(/(?:[Ii]'?m|[Ii]t'?s|[Nn]ame'?s|[Tt]his is)\s+([A-Z][a-zA-Z'-]+(?:\s+[A-Z][a-zA-Z'-]+)?)/)
    const name = nameMatch?.[1]
    if (!name) {
      return { text: `${describeSlot(picked)} it is. Could I take your name for the booking? [service:${service}]`, toolCalls: calls }
    }
    const r = runTool("book", { service_id: service, date: picked.date, time: picked.time, caller_name: name }, today)
    calls.push({ name: "book", input: { service_id: service, date: picked.date, time: picked.time, caller_name: name }, result: r.summary })
    const d = r.data as { service: string; date: string; time: string; clinician: string } | undefined
    return {
      text: r.ok
        ? `That's booked, ${name}. ${describeSlot(picked)} with ${d?.clinician}. We'll text you a reminder the day before.`
        : "That slot has just gone, I'm sorry. Shall I look for another?",
      toolCalls: calls, outcome: r.ok ? "booked" : undefined, booking: r.ok ? (r.data as Record<string, unknown>) : undefined,
    }
  }

  // Wants an appointment. Checked before the knowledge base, because "can I be seen?" is a
  // booking request even though it is phrased as a question.
  const wantsAppointment = /\b(book|appointment|slot|see someone|come in|fit me in|be seen|get in|squeeze me in)\b/i.test(last)
    || /\b(toothache|tooth ache|pain|broken|chipped|cracked|swollen|filling fell|lost a filling)\b/i.test(last)
  if (wantsAppointment) {
    const service = guessService(last)
    const r = runTool("check_slots", { service_id: service, from_date: today }, today)
    calls.push({ name: "check_slots", input: { service_id: service, from_date: today }, result: r.summary })
    const slots = (r.data as { date: string; time: string }[] | undefined) ?? []
    const svc = serviceById(service)!
    if (!slots.length) return { text: "I haven't got anything free in the next three weeks, I'm afraid. Shall I take a message?", toolCalls: calls }
    const [a, b] = slots
    return {
      text: `I can offer ${/^[aeiou]/i.test(svc.name) ? "an" : "a"} ${svc.name.toLowerCase()}. The next is ${describeSlot(a)}${b ? `, or ${describeSlot(b)}` : ""}. Which suits you? [service:${service}]`,
      toolCalls: calls,
    }
  }

  // A question the knowledge base can answer.
  const found = searchFaqs(last)
  if (found.length) {
    const r = runTool("faq", { question: last }, today)
    calls.push({ name: "faq", input: { question: last }, result: r.summary })
    return { text: found[0].a, toolCalls: calls, outcome: "answered" }
  }

  if (!last.trim()) return { text: "Good morning, Northgate Dental. How can I help?", toolCalls: calls }

  const r = runTool("take_message", { reason: `Caller asked: "${last}"`, urgency: "routine" }, today)
  calls.push({ name: "take_message", input: { urgency: "routine" }, result: r.summary })
  return { text: "I'm not sure I can help with that one, but I'll leave a message for the team and someone will ring you back. Is there anything else?", toolCalls: calls, outcome: "escalated" }
}

export const demoServices = services
