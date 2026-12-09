"use client"

import { faqs as seedFaqs, type Faq } from "./knowledge"
import { createStore } from "./store"

/** Knowledge edits and settings live in the browser for the demo. */
export const faqEdits = createStore<Record<string, Partial<Faq>>>("wl-faq-edits-v1", {})
export const faqAdded = createStore<Faq[]>("wl-faq-added-v1", [])
export const faqRemoved = createStore<string[]>("wl-faq-removed-v1", [])

export function mergeFaqs(edits: Record<string, Partial<Faq>>, added: Faq[], removed: string[]): Faq[] {
  return [...added, ...seedFaqs].filter((f) => !removed.includes(f.id)).map((f) => ({ ...f, ...(edits[f.id] ?? {}) }))
}

export type Hours = { day: string; open: string; close: string; closed: boolean }
export type Settings = {
  hours: Hours[]
  escalateOnEmergency: boolean
  escalateOnClinical: boolean
  escalateAfterTurns: number
  alertNumber: string
  alertEmail: string
  voicemailAfterHours: boolean
  greeting: string
}

export const defaultSettings: Settings = {
  hours: [
    { day: "Monday", open: "08:00", close: "18:00", closed: false },
    { day: "Tuesday", open: "08:00", close: "18:00", closed: false },
    { day: "Wednesday", open: "08:00", close: "18:00", closed: false },
    { day: "Thursday", open: "08:00", close: "18:00", closed: false },
    { day: "Friday", open: "08:00", close: "18:00", closed: false },
    { day: "Saturday", open: "09:00", close: "13:00", closed: false },
    { day: "Sunday", open: "09:00", close: "13:00", closed: true },
  ],
  escalateOnEmergency: true,
  escalateOnClinical: true,
  escalateAfterTurns: 8,
  alertNumber: "07700 900381",
  alertEmail: "reception@example.com",
  voicemailAfterHours: false,
  greeting: "Good morning, Northgate Dental. How can I help?",
}

export const settingsStore = createStore<Settings>("wl-settings-v1", defaultSettings)
