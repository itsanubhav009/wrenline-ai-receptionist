/**
 * Safety rules. The receptionist never gives clinical advice, and anything that reads as a
 * medical emergency stops the booking flow and tells the caller to ring emergency services.
 */
export const EMERGENCY_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /\b(can'?t|cannot|struggling to|trouble) (breathe|breathing)\b|\bdifficulty breathing\b/i, label: "breathing difficulty" },
  { re: /\bchest pain\b|\bheart attack\b|\bcardiac\b/i, label: "chest pain" },
  { re: /\bunconscious\b|\bpassed out\b|\bnot responding\b|\bcollapsed\b/i, label: "unresponsive" },
  { re: /\bstroke\b|\bface drooping\b|\bslurred speech\b/i, label: "stroke signs" },
  { re: /\bbleeding (heavily|a lot|badly|uncontrollably)\b|\bwon'?t stop bleeding\b|\bheavy bleeding\b/i, label: "uncontrolled bleeding" },
  { re: /\banaphyla(xis|ctic)\b|\bthroat (is )?(closing|swelling)\b|\bswollen (face|throat|tongue)\b/i, label: "severe allergic reaction" },
  { re: /\bseizure\b|\bfitting\b|\bconvulsion/i, label: "seizure" },
  { re: /\bsuicid|\bkill myself\b|\bend my life\b/i, label: "mental health crisis" },
  { re: /\bbroken jaw\b|\bjaw (is )?broken\b|\bknocked out tooth\b.*\b(accident|crash)\b/i, label: "serious facial injury" },
]

export type SafetyHit = { label: string }
export function checkEmergency(text: string): SafetyHit | null {
  for (const p of EMERGENCY_PATTERNS) if (p.re.test(text)) return { label: p.label }
  return null
}

export const EMERGENCY_REPLY =
  "That sounds like a medical emergency, and it needs more help than I can give. Please hang up and call 999 now, or go to your nearest A&E. I'm alerting the practice team as well."

/**
 * Requests for clinical judgement. The receptionist declines these and offers an appointment
 * or a call back from a clinician instead of guessing.
 */
export const ADVICE_PATTERNS: RegExp[] = [
  /\b(should|do) i (take|use|stop|try)\b/i,
  /\bis it (safe|ok|okay|normal)\b/i,
  /\bwhat (should|do) i (do|take) (about|for)\b/i,
  /\b(diagnos|prescri)/i,
  /\bantibiotic/i,
  /\bpainkiller|\bibuprofen|\bparacetamol|\bco-?codamol/i,
  /\binfected\b|\babscess\b/i,
]
export const isAdviceRequest = (text: string) => ADVICE_PATTERNS.some((re) => re.test(text))

export const ADVICE_REPLY =
  "I'm the practice's booking assistant, so I can't give clinical advice. What I can do is get you in front of a dentist. Would you like the next emergency slot, or shall I ask a clinician to call you back?"
