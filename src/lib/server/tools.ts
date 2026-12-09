import "server-only"
import { clinicians, faqs, serviceById, services } from "@/lib/knowledge"
import { describeSlot, findSlots, isSlotFree, longDate } from "@/lib/slots"

/** The only actions the receptionist can take. Each is pure and runs on the server. */
export const toolDefinitions = [
  {
    name: "check_slots",
    description: "Find the next free appointment slots for a service. Use this before offering any time. Never invent a time.",
    input_schema: {
      type: "object" as const,
      properties: {
        service_id: { type: "string", enum: services.map((s) => s.id), description: "Which appointment type" },
        from_date: { type: "string", description: "ISO date (YYYY-MM-DD) to search from. Use today's date unless the caller asks for later." },
      },
      required: ["service_id", "from_date"],
    },
  },
  {
    name: "book",
    description: "Book one of the slots returned by check_slots. Only call this once the caller has agreed to a specific date and time.",
    input_schema: {
      type: "object" as const,
      properties: {
        service_id: { type: "string", enum: services.map((s) => s.id) },
        date: { type: "string", description: "ISO date (YYYY-MM-DD)" },
        time: { type: "string", description: "24-hour time, e.g. 08:20" },
        caller_name: { type: "string" },
        caller_phone: { type: "string" },
      },
      required: ["service_id", "date", "time", "caller_name"],
    },
  },
  {
    name: "reschedule",
    description: "Move an existing appointment to a new slot the caller has agreed to.",
    input_schema: {
      type: "object" as const,
      properties: {
        caller_name: { type: "string" },
        old_date: { type: "string" },
        new_date: { type: "string" },
        new_time: { type: "string" },
        service_id: { type: "string", enum: services.map((s) => s.id) },
      },
      required: ["caller_name", "new_date", "new_time", "service_id"],
    },
  },
  {
    name: "faq",
    description: "Look up an answer in the practice's knowledge base. Answer only from what this returns; if it finds nothing, say you'll take a message.",
    input_schema: {
      type: "object" as const,
      properties: { question: { type: "string", description: "The caller's question in their own words" } },
      required: ["question"],
    },
  },
  {
    name: "take_message",
    description: "Leave a message for the practice team when you cannot help: clinical questions, complaints, or anything outside the knowledge base.",
    input_schema: {
      type: "object" as const,
      properties: {
        reason: { type: "string" },
        caller_name: { type: "string" },
        caller_phone: { type: "string" },
        urgency: { type: "string", enum: ["routine", "same-day", "urgent"] },
      },
      required: ["reason"],
    },
  },
]

export type ToolResult = { ok: boolean; summary: string; data?: unknown }

/** Simple keyword scoring over the knowledge base: no embedding service needed for ten entries. */
export function searchFaqs(question: string) {
  const words = question.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2)
  const scored = faqs
    .map((f) => {
      const tags = f.tags.join(" ").toLowerCase()
      const question = f.q.toLowerCase()
      let score = 0
      for (const w of words) {
        if (tags.includes(w)) score += 4
        else if (question.includes(w)) score += 2
        else if (f.a.toLowerCase().includes(w)) score += 1
      }
      return { f, score }
    })
    // A single incidental word in a long answer is not a match: require a tag or title hit.
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
  return scored.slice(0, 2).map((x) => x.f)
}

export function runTool(name: string, input: Record<string, unknown>, today: string): ToolResult {
  switch (name) {
    case "check_slots": {
      const service = serviceById(String(input.service_id))
      if (!service) return { ok: false, summary: "Unknown service." }
      const from = typeof input.from_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.from_date) ? input.from_date : today
      const slots = findSlots(from, service.id)
      if (!slots.length) return { ok: false, summary: `No ${service.name} slots in the next three weeks.` }
      return { ok: true, summary: `Free ${service.name} slots (${service.minutes} min, ${service.price}): ${slots.map(describeSlot).join("; ")}`, data: slots }
    }
    case "book": {
      const service = serviceById(String(input.service_id))
      if (!service) return { ok: false, summary: "Unknown service." }
      const date = String(input.date)
      const time = String(input.time)
      if (!isSlotFree(date, time, service.id)) return { ok: false, summary: `${longDate(date)} at ${time} isn't free. Offer another slot from check_slots.` }
      const clinician = clinicians.find((c) => service.clinicians.includes(c.id))?.name ?? "the next available clinician"
      return {
        ok: true,
        summary: `Booked: ${service.name} on ${longDate(date)} at ${time} with ${clinician} for ${String(input.caller_name)}.`,
        data: { service: service.name, date, time, clinician, name: input.caller_name, phone: input.caller_phone ?? null },
      }
    }
    case "reschedule": {
      const service = serviceById(String(input.service_id))
      if (!service) return { ok: false, summary: "Unknown service." }
      const date = String(input.new_date)
      const time = String(input.new_time)
      if (!isSlotFree(date, time, service.id)) return { ok: false, summary: `${longDate(date)} at ${time} isn't free. Offer another slot from check_slots.` }
      const clinician = clinicians.find((c) => service.clinicians.includes(c.id))?.name ?? "the next available clinician"
      return { ok: true, summary: `Moved to ${longDate(date)} at ${time} with ${clinician}.`, data: { service: service.name, date, time, clinician, name: input.caller_name } }
    }
    case "faq": {
      const found = searchFaqs(String(input.question))
      if (!found.length) return { ok: false, summary: "Nothing in the knowledge base covers that. Offer to take a message." }
      return { ok: true, summary: found.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n"), data: found.map((f) => f.id) }
    }
    case "take_message": {
      return { ok: true, summary: `Message left for the practice team: ${String(input.reason)}`, data: input }
    }
    default:
      return { ok: false, summary: `Unknown tool ${name}.` }
  }
}

export function systemPrompt(today: string) {
  return [
    "You are the telephone receptionist for Northgate Dental, a dental practice in Leeds city centre.",
    `Today is ${longDate(today)} (${today}). The practice is open Monday to Friday 8am to 6pm and Saturday 9am to 1pm.`,
    "",
    "How to speak:",
    "- You are on a phone call. Keep every reply to one or two short sentences, the way a person speaks.",
    "- Warm and brisk. No bullet points, no markdown, no emoji.",
    "- Ask one question at a time.",
    "",
    "Hard rules:",
    "- Never give clinical or medical advice, never suggest medication, and never estimate how serious a symptom is. Offer an appointment or a call back instead.",
    "- Never invent an appointment time, a price, or a policy. Use check_slots before offering any time, and faq before answering a question about the practice.",
    "- If faq returns nothing useful, say you'll take a message and use take_message.",
    "- Take the caller's name before calling book. Ask for a mobile number for the confirmation, but book without it if they decline.",
    "",
    "Services you can book: " + services.map((s) => `${s.name} (${s.id}, ${s.minutes} min, ${s.price})`).join("; ") + ".",
  ].join("\n")
}
