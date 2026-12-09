/** Wrenline is the SaaS product. Northgate Dental is the sample clinic it answers for. */
export const product = {
  name: "Wrenline",
  tagline: "AI voice receptionist for clinics",
  email: "hello@example.com",
} as const

export const clinic = {
  name: "Northgate Dental",
  area: "Leeds city centre",
  /** Ofcom drama range: never a real number. */
  phoneDisplay: "0113 496 0118",
  email: "reception@example.com",
  hours: "Mon–Fri 8am–6pm, Sat 9am–1pm",
  timezone: "Europe/London",
} as const

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://wrenline-ai-receptionist.vercel.app"
export const nav = [
  { href: "/#demo", label: "Try it" },
  { href: "/#how", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
] as const
