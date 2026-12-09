"use client"

import { useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardBody } from "@/components/ui/card"
import { CallsTable } from "./calls-table"
import { localCalls, outcomeLabel, seedCalls, type Outcome } from "@/lib/calls"
import { clinic } from "@/lib/site"
import { faqAdded, faqEdits, faqRemoved, mergeFaqs, settingsStore } from "@/lib/settings"
import { useHydrated } from "@/lib/store"
import { cn } from "@/lib/utils"

const COLOURS: Record<Outcome, string> = {
  booked: "#3EE6C4", rescheduled: "#2BB69B", answered: "#5B8CFF",
  escalated: "#FFB64D", emergency: "#FF6B6B", missed: "#4A5578",
}

const TABS = [
  { id: "calls", label: "Calls" },
  { id: "knowledge", label: "Knowledge" },
  { id: "rules", label: "Hours & escalation" },
] as const

export function Dashboard() {
  const hydrated = useHydrated()
  const local = localCalls.useValue()
  const edits = faqEdits.useValue()
  const added = faqAdded.useValue()
  const removed = faqRemoved.useValue()
  const settings = settingsStore.useValue()
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("calls")
  const [draft, setDraft] = useState({ q: "", a: "" })

  const calls = useMemo(() => [...local, ...seedCalls].sort((a, b) => b.at.localeCompare(a.at)), [local])
  const faqs = useMemo(() => mergeFaqs(edits, added, removed), [edits, added, removed])

  const byOutcome = (Object.keys(outcomeLabel) as Outcome[])
    .map((o) => ({ outcome: o, label: outcomeLabel[o], calls: calls.filter((c) => c.outcome === o).length }))
    .filter((r) => r.calls > 0)

  const handled = calls.filter((c) => c.outcome === "booked" || c.outcome === "rescheduled" || c.outcome === "answered").length
  const stats = [
    ["Calls", String(calls.length)],
    ["Handled without staff", `${calls.length ? Math.round((handled / calls.length) * 100) : 0}%`],
    ["Appointments made", String(calls.filter((c) => c.outcome === "booked" || c.outcome === "rescheduled").length)],
    ["Needed a person", String(calls.filter((c) => c.outcome === "escalated" || c.outcome === "emergency").length)],
  ] as const

  return (
    <div className="wl-container py-10 md:py-14">
      <p className="wl-eyebrow">{clinic.name}</p>
      <h1 className="mt-3 text-[32px] md:text-[44px]">Reception dashboard</h1>
      <p className="mt-3 max-w-2xl text-mist-soft">Every call the receptionist took, what it did, and the rules it followed. Changes save in this browser; a live clinic adds sign-in and a database.</p>

      <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* A dl may group each pair in a single div; a second nested div would break the markup. */}
        {stats.map(([k, v]) => (
          <div key={k} className="wl-card p-5 md:p-6">
            <dt className="text-[11px] uppercase tracking-wider text-mist-dim">{k}</dt>
            <dd className="wl-num mt-1.5 text-3xl font-semibold">{hydrated ? v : "—"}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex gap-1 border-b border-line" role="tablist" aria-label="Dashboard sections">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} data-testid={`tab-${t.id}`}
            className={cn("-mb-px min-h-12 border-b-2 px-4 text-sm font-medium transition-colors", tab === t.id ? "border-aqua text-mist" : "border-transparent text-mist-dim hover:text-mist-soft")}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "calls" && (
        <div className="pt-7">
          <Card>
            <CardBody>
              <h2 className="text-lg">Outcomes</h2>
              <p className="mt-1 text-sm text-mist-dim">What happened on each call.</p>
              <div className="mt-5 h-[260px]" data-testid="outcomes-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byOutcome} margin={{ top: 4, right: 8, bottom: 4, left: -18 }}>
                    <CartesianGrid stroke="#1E2A4D" vertical={false} />
                    <XAxis dataKey="label" stroke="#6D7A98" fontSize={11} tickLine={false} axisLine={{ stroke: "#1E2A4D" }} interval={0} />
                    <YAxis stroke="#6D7A98" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip cursor={{ fill: "#13204A55" }} contentStyle={{ background: "#0E1630", border: "1px solid #1E2A4D", borderRadius: 12, fontSize: 12, color: "#E8EDF8" }} />
                    <Bar dataKey="calls" radius={[6, 6, 0, 0]}>
                      {byOutcome.map((r) => <Cell key={r.outcome} fill={COLOURS[r.outcome]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardBody>
          </Card>
          <div className="mt-6"><CallsTable calls={calls} /></div>
        </div>
      )}

      {tab === "knowledge" && (
        <div className="pt-7">
          <Card>
            <CardBody>
              <h2 className="text-lg">Add an answer</h2>
              <p className="mt-1 text-sm text-mist-dim">The receptionist answers only from these. Anything not here becomes a message for your team.</p>
              <form className="mt-4 grid gap-3" onSubmit={(e) => {
                e.preventDefault()
                if (!draft.q.trim() || !draft.a.trim()) return
                faqAdded.set((prev) => [{ id: `f-${Math.random().toString(36).slice(2, 7)}`, q: draft.q.trim(), a: draft.a.trim(), tags: draft.q.toLowerCase().split(/\s+/).filter((w) => w.length > 3).slice(0, 4) }, ...prev])
                setDraft({ q: "", a: "" })
              }}>
                <label className="text-sm">Question
                  <input value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} data-testid="faq-q"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-night-800 px-3.5 text-sm text-mist placeholder:text-mist-dim focus:outline-2 focus:outline-aqua" placeholder="Do you offer payment plans?" />
                </label>
                <label className="text-sm">Answer
                  <textarea value={draft.a} onChange={(e) => setDraft({ ...draft, a: e.target.value })} rows={3} data-testid="faq-a"
                    className="mt-1.5 w-full rounded-xl border border-line bg-night-800 px-3.5 py-2.5 text-sm text-mist placeholder:text-mist-dim focus:outline-2 focus:outline-aqua" placeholder="Yes, interest-free over six months on treatment above £500." />
                </label>
                <Button type="submit" className="justify-self-start" data-testid="faq-add"><Plus className="size-4" /> Add to the knowledge base</Button>
              </form>
            </CardBody>
          </Card>

          <ul className="mt-6 space-y-3" data-testid="faq-list">
            {faqs.map((f) => (
              <li key={f.id}>
                <Card>
                  <CardBody className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium">{f.q}</p>
                      <textarea defaultValue={f.a} rows={2} aria-label={`Answer to: ${f.q}`} data-testid="faq-edit"
                        onBlur={(e) => { if (e.target.value !== f.a) faqEdits.set((prev) => ({ ...prev, [f.id]: { ...(prev[f.id] ?? {}), a: e.target.value } })) }}
                        className="mt-2 w-full resize-y rounded-xl border border-transparent bg-transparent text-sm leading-relaxed text-mist-soft hover:border-line focus:border-line focus:outline-2 focus:outline-aqua" />
                      <div className="mt-2 flex flex-wrap gap-1.5">{f.tags.map((t) => <Badge key={t} tone="quiet">{t}</Badge>)}</div>
                    </div>
                    <Button variant="ghost" size="icon" aria-label={`Remove: ${f.q}`} data-testid="faq-remove"
                      onClick={() => faqRemoved.set((prev) => [...prev, f.id])}><Trash2 className="size-4" /></Button>
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "rules" && (
        <div className="grid gap-6 pt-7 lg:grid-cols-2">
          <Card>
            <CardBody>
              <h2 className="text-lg">Opening hours</h2>
              <p className="mt-1 text-sm text-mist-dim">The receptionist only offers slots inside these.</p>
              <ul className="mt-4 space-y-1.5" data-testid="hours-list">
                {settings.hours.map((h, i) => (
                  <li key={h.day} className="flex items-center justify-between gap-3 rounded-xl border border-line-soft px-3 py-2">
                    <span className="text-sm">{h.day}</span>
                    {h.closed ? <Badge tone="quiet">Closed</Badge> : (
                      <span className="flex items-center gap-2">
                        <input type="time" value={h.open} aria-label={`${h.day} opening time`} data-testid="hours-open"
                          onChange={(e) => settingsStore.set((s) => ({ ...s, hours: s.hours.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)) }))}
                          className="min-h-9 rounded-lg border border-line bg-night-800 px-2 text-xs text-mist" />
                        <span className="text-mist-dim">–</span>
                        <input type="time" value={h.close} aria-label={`${h.day} closing time`}
                          onChange={(e) => settingsStore.set((s) => ({ ...s, hours: s.hours.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)) }))}
                          className="min-h-9 rounded-lg border border-line bg-night-800 px-2 text-xs text-mist" />
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h2 className="text-lg">Escalation</h2>
              <p className="mt-1 text-sm text-mist-dim">When the receptionist stops and fetches a person.</p>
              <div className="mt-4 space-y-3" data-testid="escalation-rules">
                {([
                  ["escalateOnEmergency", "Emergency phrases → tell the caller to ring 999 and alert staff", true],
                  ["escalateOnClinical", "Clinical questions → decline and offer a call back", true],
                  ["voicemailAfterHours", "Outside opening hours → take a message instead of booking", false],
                ] as const).map(([key, label, locked]) => (
                  <label key={key} className="flex items-start gap-3 rounded-xl border border-line-soft p-3">
                    <input type="checkbox" checked={settings[key]} disabled={locked} data-testid={`rule-${key}`}
                      onChange={(e) => settingsStore.set((s) => ({ ...s, [key]: e.target.checked }))}
                      className="mt-0.5 size-4 accent-[#3EE6C4] disabled:opacity-60" />
                    <span className="text-sm text-mist-soft">{label}{locked && <Badge tone="alert" className="ml-2">Always on</Badge>}</span>
                  </label>
                ))}
                <label className="block rounded-xl border border-line-soft p-3 text-sm">
                  Alert number for emergencies
                  <input value={settings.alertNumber} onChange={(e) => settingsStore.set((s) => ({ ...s, alertNumber: e.target.value }))} data-testid="alert-number"
                    className="wl-num mt-1.5 min-h-11 w-full rounded-xl border border-line bg-night-800 px-3.5 text-sm text-mist focus:outline-2 focus:outline-aqua" />
                </label>
                <label className="block rounded-xl border border-line-soft p-3 text-sm">
                  Greeting
                  <input value={settings.greeting} onChange={(e) => settingsStore.set((s) => ({ ...s, greeting: e.target.value }))} data-testid="greeting"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-night-800 px-3.5 text-sm text-mist focus:outline-2 focus:outline-aqua" />
                </label>
              </div>
              <p className="mt-4 text-xs text-mist-dim">Changes save as you type.</p>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  )
}
