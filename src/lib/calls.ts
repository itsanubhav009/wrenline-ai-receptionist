"use client"

import { createStore } from "./store"

export type Turn = { role: "caller" | "agent"; text: string; at: string }
export type Outcome = "booked" | "rescheduled" | "answered" | "escalated" | "emergency" | "missed"

export type CallRecord = {
  id: string
  at: string
  /** How the caller reached the assistant in this demo. */
  channel: "voice" | "chat"
  callerName?: string
  callerPhone?: string
  reason: string
  outcome: Outcome
  durationSec: number
  turns: Turn[]
  booking?: { service: string; date: string; time: string; clinician: string }
  escalation?: string
  seed?: boolean
}

export const outcomeLabel: Record<Outcome, string> = {
  booked: "Booked", rescheduled: "Rescheduled", answered: "Question answered",
  escalated: "Escalated to staff", emergency: "Emergency redirect", missed: "Caller hung up",
}

const t = (d: number, h: number, m = 0) => new Date(Date.UTC(2026, 11, 9 + d, h, m)).toISOString()

/** Sample call log so the dashboard is never empty. Everyone here is fictional. */
export const seedCalls: CallRecord[] = [
  {
    id: "WL-8841", at: t(-0, 8, 12), channel: "voice", callerName: "Marta Kowalczyk", callerPhone: "07700 900142",
    reason: "Toothache, wanted the first emergency slot", outcome: "booked", durationSec: 96,
    booking: { service: "Emergency appointment", date: "2026-12-10", time: "08:20", clinician: "Dr Hale" },
    turns: [
      { role: "agent", text: "Good morning, Northgate Dental. How can I help?", at: t(-0, 8, 12) },
      { role: "caller", text: "I've had a really bad toothache since last night. Can I be seen today?", at: t(-0, 8, 12) },
      { role: "agent", text: "I'm sorry to hear that. I can't advise on the pain itself, but I can get you in front of a dentist. We hold emergency slots each weekday morning. The next one is tomorrow at 08:20 with Dr Hale. Shall I book it?", at: t(-0, 8, 12) },
      { role: "caller", text: "Yes please.", at: t(-0, 8, 13) },
      { role: "agent", text: "Booked. Tomorrow, Wednesday 10 December at 08:20 with Dr Hale. Could I take your name and a mobile number for the confirmation?", at: t(-0, 8, 13) },
    ],
    seed: true,
  },
  {
    id: "WL-8840", at: t(-0, 7, 48), channel: "voice", callerName: "Unknown", reason: "Asked about parking and opening hours",
    outcome: "answered", durationSec: 41,
    turns: [
      { role: "caller", text: "Is there anywhere to park at the practice?", at: t(-0, 7, 48) },
      { role: "agent", text: "There are six spaces behind the practice, reached from Clarendon Lane, and they're free while you're in the chair. On-street parking on Northgate is pay and display.", at: t(-0, 7, 48) },
    ],
    seed: true,
  },
  {
    id: "WL-8839", at: t(-1, 19, 22), channel: "voice", callerName: "Unknown", callerPhone: "07700 900318",
    reason: "Caller described difficulty breathing", outcome: "emergency", durationSec: 22,
    escalation: "Emergency phrase detected (breathing difficulty). Caller told to ring 999; duty manager alerted by SMS.",
    turns: [
      { role: "caller", text: "My face has swollen up and I'm struggling to breathe properly.", at: t(-1, 19, 22) },
      { role: "agent", text: "That sounds like a medical emergency, and it needs more help than I can give. Please hang up and call 999 now, or go to your nearest A&E. I'm alerting the practice team as well.", at: t(-1, 19, 22) },
    ],
    seed: true,
  },
  {
    id: "WL-8838", at: t(-1, 16, 5), channel: "voice", callerName: "Dev Patel", callerPhone: "07700 900225",
    reason: "Moved a hygienist appointment", outcome: "rescheduled", durationSec: 73,
    booking: { service: "Hygienist", date: "2026-12-18", time: "11:40", clinician: "Ms Bergström" },
    turns: [
      { role: "caller", text: "I need to move my hygienist appointment next week, something's come up.", at: t(-1, 16, 5) },
      { role: "agent", text: "Of course. I can see it. The next hygienist slots are Thursday 18 December at 11:40 or Friday 19 December at 09:20. Which suits?", at: t(-1, 16, 5) },
      { role: "caller", text: "Thursday please.", at: t(-1, 16, 6) },
    ],
    seed: true,
  },
  {
    id: "WL-8837", at: t(-2, 10, 31), channel: "voice", callerName: "Unknown", reason: "Asked whether to take antibiotics",
    outcome: "escalated", durationSec: 58,
    escalation: "Clinical advice requested. Call-back request left for Dr Odu.",
    turns: [
      { role: "caller", text: "I've got a swelling on my gum, should I take the antibiotics I've got left over?", at: t(-2, 10, 31) },
      { role: "agent", text: "I'm the practice's booking assistant, so I can't give clinical advice. What I can do is get you in front of a dentist. Would you like the next emergency slot, or shall I ask a clinician to call you back?", at: t(-2, 10, 31) },
      { role: "caller", text: "A call back would be good.", at: t(-2, 10, 32) },
    ],
    seed: true,
  },
  {
    id: "WL-8836", at: t(-2, 9, 2), channel: "voice", callerName: "Unknown", reason: "NHS registration question",
    outcome: "answered", durationSec: 64,
    turns: [
      { role: "caller", text: "Are you taking on NHS patients?", at: t(-2, 9, 2) },
      { role: "agent", text: "The NHS list is currently closed to new adult patients and we keep a waiting list. Children under 18 registered with a parent here are seen on the NHS. Private appointments are usually available within a week.", at: t(-2, 9, 2) },
    ],
    seed: true,
  },
  { id: "WL-8835", at: t(-3, 18, 44), channel: "voice", callerName: "Unknown", reason: "Hung up before speaking", outcome: "missed", durationSec: 7, turns: [], seed: true },
]

export const localCalls = createStore<CallRecord[]>("wl-calls-v1", [])
export const newCallId = () => `WL-${Math.floor(1000 + Math.random() * 8999)}`
