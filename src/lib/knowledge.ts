/** The clinic's knowledge base. The receptionist may answer only from this. */
export type Faq = { id: string; q: string; a: string; tags: string[] }

export const faqs: Faq[] = [
  { id: "f-park", q: "Is there parking?", a: "There are six spaces behind the practice, reached from Clarendon Lane. They're free for patients while you're in the chair. On-street parking on Northgate is pay and display.", tags: ["parking", "car", "directions"] },
  { id: "f-nhs", q: "Do you take NHS patients?", a: "The NHS list is currently closed to new adult patients, and we keep a waiting list. Children under 18 registered with a parent at the practice are seen on the NHS. Private appointments are available within a week.", tags: ["nhs", "private", "register"] },
  { id: "f-price-checkup", q: "How much is a check-up?", a: "A private examination is £58, and that includes any small X-rays taken on the day. A hygienist appointment is £72 for 30 minutes.", tags: ["price", "cost", "check-up", "exam"] },
  { id: "f-price-filling", q: "How much is a filling?", a: "White fillings start at £145 and the price depends on the size. The dentist confirms the cost at the examination before anything goes ahead.", tags: ["price", "filling"] },
  { id: "f-emergency", q: "Do you see emergencies?", a: "We keep two emergency slots each weekday morning. Ring as early as you can, because they go quickly. If you're in severe pain overnight, NHS 111 can direct you to the out-of-hours dental service.", tags: ["emergency", "pain", "urgent"] },
  { id: "f-cancel", q: "What's the cancellation policy?", a: "Please give us 24 hours' notice. A missed appointment without notice is charged at £35, which the practice manager can waive in genuine circumstances.", tags: ["cancel", "reschedule", "missed"] },
  { id: "f-nervous", q: "I'm nervous about the dentist. Can you help?", a: "Yes. Tell us when you book and we'll put you with Dr Hale, who runs longer appointments for anxious patients. You can also come in just to meet the team first, with nothing done on the day.", tags: ["nervous", "anxious", "phobia"] },
  { id: "f-hours", q: "What are your opening hours?", a: "Monday to Friday 8am to 6pm, and Saturday 9am to 1pm. We're closed on Sundays and bank holidays.", tags: ["hours", "open", "closed", "saturday"] },
  { id: "f-new", q: "How do I register as a new patient?", a: "New private patients can book straight in; bring photo ID and a list of any medication. The first visit is a full examination, which takes about 40 minutes.", tags: ["register", "new patient", "join"] },
  { id: "f-whitening", q: "Do you do teeth whitening?", a: "Yes, home whitening with custom trays is £320 and takes two appointments. Whitening needs a check-up first, since it can't be done on untreated decay or gum disease.", tags: ["whitening", "cosmetic", "price"] },
]

export type Clinician = { id: string; name: string; role: string; note: string }
export const clinicians: Clinician[] = [
  { id: "c-hale", name: "Dr Hale", role: "Dentist", note: "Longer appointments for anxious patients" },
  { id: "c-odu", name: "Dr Odu", role: "Dentist", note: "Implants and crowns" },
  { id: "c-berg", name: "Ms Bergström", role: "Hygienist", note: "Hygiene and gum health" },
]

/** Appointment types the receptionist is allowed to book. */
export type Service = { id: string; name: string; minutes: number; price: string; clinicians: string[] }
export const services: Service[] = [
  { id: "s-exam", name: "Check-up and examination", minutes: 30, price: "£58", clinicians: ["c-hale", "c-odu"] },
  { id: "s-hygiene", name: "Hygienist", minutes: 30, price: "£72", clinicians: ["c-berg"] },
  { id: "s-emergency", name: "Emergency appointment", minutes: 20, price: "£75", clinicians: ["c-hale", "c-odu"] },
  { id: "s-filling", name: "Filling", minutes: 45, price: "from £145", clinicians: ["c-hale", "c-odu"] },
  { id: "s-new", name: "New patient examination", minutes: 40, price: "£58", clinicians: ["c-hale", "c-odu"] },
]
export const serviceById = (id: string) => services.find((s) => s.id === id)
