/**
 * The clinic diary. Deterministic from the date, so the demo shows a believable
 * half-full diary without a database and without flickering between renders.
 */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

export const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}
export const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay()
export function longDate(iso: string) {
  const dt = new Date(`${iso}T00:00:00Z`)
  return `${DAYS[dt.getUTCDay()]} ${dt.getUTCDate()} ${MONTHS[dt.getUTCMonth()]}`
}
export const isOpen = (iso: string) => weekday(iso) !== 0

function hash(s: string) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

export function timesFor(iso: string) {
  const wd = weekday(iso)
  if (wd === 0) return []
  const out: string[] = []
  const end = wd === 6 ? 13 * 60 : 18 * 60
  const start = wd === 6 ? 9 * 60 : 8 * 60
  for (let t = start; t < end; t += 20) {
    if (t >= 13 * 60 && t < 14 * 60 && wd !== 6) continue // lunch
    out.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`)
  }
  return out
}

export const isTaken = (iso: string, time: string) => hash(`${iso}|${time}`) % 10 < 6

/** Emergency slots live in the first weekday hour; everything else is booked outside it. */
function inServiceWindow(serviceId: string, date: string, time: string) {
  const emergencyWindow = time >= "08:00" && time < "09:00" && weekday(date) !== 6
  return serviceId === "s-emergency" ? emergencyWindow : !emergencyWindow
}

/** Is this exact slot bookable? Used to validate a booking, where "not today" does not apply. */
export function isSlotFree(date: string, time: string, serviceId: string) {
  return isOpen(date) && timesFor(date).includes(time) && inServiceWindow(serviceId, date, time) && !isTaken(date, time)
}

/** Free slots for a service, from a given date. Never offers today, so there is time to travel. */
export function findSlots(fromIso: string, serviceId: string, limit = 4) {
  const out: { date: string; time: string }[] = []
  for (let i = 0; i < 21 && out.length < limit; i++) {
    const date = addDays(fromIso, i)
    if (!isOpen(date)) continue
    if (i === 0) continue // never offer today: the demo always books ahead
    for (const time of timesFor(date)) {
      if (!inServiceWindow(serviceId, date, time)) continue
      if (isTaken(date, time)) continue
      out.push({ date, time })
      if (out.length >= limit) break
    }
  }
  return out
}

export function describeSlot(s: { date: string; time: string }) {
  return `${longDate(s.date)} at ${s.time}`
}
