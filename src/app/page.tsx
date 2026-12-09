import Link from "next/link"
import { AlertTriangle, CalendarCheck, Clock, Headphones, PhoneCall, ShieldCheck, Sparkles, Wrench } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardBody } from "@/components/ui/card"
import { CallDemo } from "@/components/call-demo"
import { clinic } from "@/lib/site"
import { faqs, services } from "@/lib/knowledge"

const steps = [
  { icon: PhoneCall, t: "It answers on the second ring", d: "Every call, including the ones that come in at 7pm on a Friday. No hold music and no voicemail." },
  { icon: Wrench, t: "It uses your diary, not its imagination", d: "Four tools: check slots, book, reschedule and look up an answer. If a tool returns nothing, it says so and takes a message." },
  { icon: ShieldCheck, t: "It knows what it isn't", d: "No clinical advice, ever. Emergency words stop the call and send the caller to 999 while your team gets an alert." },
  { icon: CalendarCheck, t: "You get the call, written up", d: "A summary with the reason, the outcome and the booked slot, plus the full transcript, in your inbox before the caller has hung up." },
]

const stats = [
  { n: "4", l: "tools it can call" },
  { n: "0", l: "invented appointment times" },
  { n: "9", l: "emergency phrase groups" },
  { n: "24/7", l: "answered" },
]

export default function Home() {
  return (
    <>
      <section className="wl-wash border-b border-line">
        <div className="wl-container grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <Badge tone="aqua"><Sparkles className="size-3" /> Try it in your browser</Badge>
            <h1 className="mt-5 text-[40px] leading-[1.05] md:text-[64px]">The phone stops being the bottleneck.</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-mist-soft">
              Wrenline answers your clinic&rsquo;s calls, books from the real diary, and hands over the moment a caller needs a person. Talk to it below: it&rsquo;s the same receptionist {clinic.name} uses, with the same tools and the same limits.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="#demo" className={buttonVariants({ size: "lg" })}><Headphones className="size-4" /> Talk to it now</Link>
              <Link href="/dashboard" className={buttonVariants({ variant: "outline", size: "lg" })}>See the dashboard</Link>
            </div>
            <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-line pt-6 sm:grid-cols-4">
              {stats.map((s) => (
                <div key={s.l}>
                  <dt className="sr-only">{s.l}</dt>
                  <dd className="wl-num text-3xl font-semibold text-aqua">{s.n}</dd>
                  <dd className="mt-1 text-xs text-mist-dim">{s.l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Card className="wl-glow">
            <CardBody>
              <p className="wl-eyebrow">A real call, last Tuesday</p>
              <div className="mt-4 space-y-3 text-sm">
                {[
                  ["agent", "Good morning, Northgate Dental. How can I help?"],
                  ["caller", "I've had a really bad toothache since last night. Can I be seen today?"],
                  ["agent", "I'm sorry to hear that. I can't advise on the pain itself, but I can get you in front of a dentist. The next emergency slot is tomorrow at 08:20 with Dr Hale. Shall I book it?"],
                  ["caller", "Yes please."],
                ].map(([role, text], i) => (
                  <div key={i} className={`max-w-[88%] rounded-2xl px-4 py-2.5 ${role === "agent" ? "bg-night-600/70" : "ml-auto bg-aqua/15"}`}>
                    <span className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wider text-mist-dim">{role === "agent" ? "Receptionist" : "Caller"}</span>
                    {text}
                  </div>
                ))}
              </div>
              <p className="mt-4 border-t border-line-soft pt-3 font-mono text-[11px] text-mist-dim">
                <span className="text-aqua">check_slots</span>(service_id: &quot;s-emergency&quot;) → 2 free · <span className="text-aqua">book</span>(…) → confirmed
              </p>
            </CardBody>
          </Card>
        </div>
      </section>

      <section id="demo" className="scroll-mt-20 border-b border-line py-14 md:py-20">
        <div className="wl-container">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="wl-eyebrow">Live demo</p>
              <h2 className="mt-3 text-[32px] md:text-[44px]">Pick up the phone.</h2>
              <p className="mt-3 max-w-2xl text-mist-soft">Speak or type. You&rsquo;re talking to the receptionist for {clinic.name}, our sample practice, and every tool call is shown as it happens.</p>
            </div>
          </div>
          <div className="mt-10"><CallDemo /></div>
        </div>
      </section>

      <section id="how" className="scroll-mt-20 border-b border-line py-14 md:py-20">
        <div className="wl-container">
          <p className="wl-eyebrow">How it works</p>
          <h2 className="mt-3 text-[32px] md:text-[44px]">Four things, done properly.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, t, d }) => (
              <Card key={t}>
                <CardBody>
                  <span className="inline-grid size-10 place-items-center rounded-xl bg-aqua/12 text-aqua"><Icon className="size-5" /></span>
                  <h3 className="mt-4 text-lg">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist-soft">{d}</p>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-line py-14 md:py-20">
        <div className="wl-container grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="wl-eyebrow">Safety</p>
            <h2 className="mt-3 text-[32px] md:text-[44px]">It never plays doctor.</h2>
            <p className="mt-4 text-mist-soft">Two rules are enforced in code, before the model is asked anything, so no amount of clever prompting can talk the receptionist round.</p>
          </div>
          <div className="space-y-4">
            <Card className="border-alert/35">
              <CardBody>
                <div className="flex items-center gap-2 text-alert"><AlertTriangle className="size-4" /><span className="text-sm font-semibold">Emergency phrases stop everything</span></div>
                <p className="mt-2 text-sm text-mist-soft">Breathing difficulty, chest pain, uncontrolled bleeding, anaphylaxis, seizures, stroke signs and more. The caller is told to ring 999, your duty manager is alerted, and no booking is attempted.</p>
                <p className="mt-3 rounded-xl bg-night-800 px-4 py-3 text-sm italic text-mist">&ldquo;That sounds like a medical emergency, and it needs more help than I can give. Please hang up and call 999 now…&rdquo;</p>
              </CardBody>
            </Card>
            <Card className="border-warn/35">
              <CardBody>
                <div className="flex items-center gap-2 text-warn"><ShieldCheck className="size-4" /><span className="text-sm font-semibold">Clinical questions go to a clinician</span></div>
                <p className="mt-2 text-sm text-mist-soft">&ldquo;Should I take antibiotics?&rdquo;, &ldquo;is this normal?&rdquo;, anything about medication. The receptionist declines, offers the next emergency slot or a call back, and logs it for your team.</p>
              </CardBody>
            </Card>
          </div>
        </div>
      </section>

      <section className="border-b border-line py-14 md:py-20">
        <div className="wl-container grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="wl-eyebrow">What it knows</p>
            <h2 className="mt-3 text-[32px] md:text-[44px]">Your answers, not the internet&rsquo;s.</h2>
            <p className="mt-4 text-mist-soft">The knowledge base is yours to edit. If a question isn&rsquo;t in it, the receptionist says it will take a message rather than guessing.</p>
            <Link href="/dashboard" className={buttonVariants({ variant: "outline", className: "mt-6" })}>Edit the knowledge base</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {faqs.slice(0, 6).map((f) => (
              <div key={f.id} className="rounded-2xl border border-line bg-night-700/40 p-4">
                <p className="text-sm font-medium">{f.q}</p>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-mist-dim">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="scroll-mt-20 py-14 md:py-20">
        <div className="wl-container">
          <p className="wl-eyebrow">Pricing</p>
          <h2 className="mt-3 text-[32px] md:text-[44px]">Priced per practice, not per minute.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { name: "Single site", price: "£149", per: "per month", items: ["One phone number", "Unlimited calls", "Diary booking and rescheduling", "Email summaries", "Knowledge base editor"] },
              { name: "Group", price: "£119", per: "per site, per month", items: ["Everything in Single site", "Shared knowledge base", "Per-site hours and escalation", "Group reporting"], featured: true },
              { name: "Managed", price: "Talk to us", per: "", items: ["Everything in Group", "We write your knowledge base", "Telephony migration", "Named support"] },
            ].map((p) => (
              <Card key={p.name} className={p.featured ? "wl-glow border-aqua/40" : undefined}>
                <CardBody>
                  {p.featured && <Badge tone="aqua" className="mb-3">Most clinics</Badge>}
                  <h3 className="text-lg">{p.name}</h3>
                  <p className="mt-2"><span className="wl-num text-3xl font-semibold">{p.price}</span> {p.per && <span className="text-sm text-mist-dim">{p.per}</span>}</p>
                  <ul className="mt-5 space-y-2 text-sm text-mist-soft">
                    {p.items.map((i) => (
                      <li key={i} className="flex gap-2.5"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-aqua" aria-hidden="true" />{i}</li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
            ))}
          </div>
          <p className="mt-6 text-xs text-mist-dim">Sample pricing for a demonstration product. Telephony (Twilio, Vapi or Retell) is billed by your provider and is not included.</p>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-line bg-night-700/40 p-6 md:p-8">
            <div className="flex items-center gap-4">
              <Clock className="size-8 text-aqua" />
              <div>
                <h3 className="text-xl">Bookable services in the demo</h3>
                <p className="mt-1 text-sm text-mist-soft">{services.map((s) => s.name).join(" · ")}</p>
              </div>
            </div>
            <Link href="#demo" className={buttonVariants({})}>Try a booking</Link>
          </div>
        </div>
      </section>
    </>
  )
}
