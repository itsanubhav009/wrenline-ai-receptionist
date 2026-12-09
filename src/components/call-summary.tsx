"use client"

import Link from "next/link"
import { AlertTriangle, CalendarCheck, Mail, RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { outcomeLabel, type CallRecord } from "@/lib/calls"
import { clinic } from "@/lib/site"
import { longDate } from "@/lib/slots"

type Tone = "aqua" | "alert" | "warn" | "neutral"
const toneFor = (o: CallRecord["outcome"]): Tone => (o === "booked" || o === "rescheduled" ? "aqua" : o === "emergency" ? "alert" : o === "escalated" ? "warn" : "neutral")

/** What the clinic sees after the call: the summary card and the email it would receive. */
export function CallSummary({ call, onRestart }: { call: CallRecord; onRestart: () => void }) {
  const mins = Math.floor(call.durationSec / 60)
  const secs = call.durationSec % 60

  const email = [
    `To: ${clinic.email}`,
    `Subject: ${call.outcome === "emergency" ? "URGENT — " : ""}Call ${call.id}: ${outcomeLabel[call.outcome]}`,
    ``,
    `Reason: ${call.reason}`,
    `Outcome: ${outcomeLabel[call.outcome]}`,
    `Duration: ${mins > 0 ? `${mins}m ` : ""}${secs}s`,
    call.booking ? `Booked: ${call.booking.service}, ${longDate(call.booking.date)} at ${call.booking.time} with ${call.booking.clinician}` : "",
    call.escalation ? `Action needed: ${call.escalation}` : "",
    ``,
    `Transcript:`,
    ...call.turns.map((t) => `  ${t.role === "agent" ? "Receptionist" : "Caller"}: ${t.text}`),
  ].filter(Boolean).join("\n")

  return (
    <div className="grid gap-6 lg:grid-cols-2" data-testid="call-summary">
      <div className="wl-card p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="wl-eyebrow">Call ended</p>
          <Badge tone={toneFor(call.outcome)} data-testid="summary-outcome">{outcomeLabel[call.outcome]}</Badge>
        </div>
        <h3 className="mt-4 text-2xl">{call.reason}</h3>
        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between gap-4 border-b border-line-soft pb-3"><dt className="text-mist-dim">Reference</dt><dd className="wl-num font-medium">{call.id}</dd></div>
          <div className="flex justify-between gap-4 border-b border-line-soft pb-3"><dt className="text-mist-dim">Length</dt><dd className="wl-num font-medium">{mins > 0 ? `${mins}m ` : ""}{secs}s</dd></div>
          <div className="flex justify-between gap-4 border-b border-line-soft pb-3"><dt className="text-mist-dim">Turns</dt><dd className="wl-num font-medium">{call.turns.length}</dd></div>
        </dl>

        {call.booking && (
          <div className="mt-6 rounded-2xl border border-aqua/30 bg-aqua/8 p-5" data-testid="summary-booking">
            <div className="flex items-center gap-2 text-aqua"><CalendarCheck className="size-4" /><span className="text-sm font-semibold">Appointment made</span></div>
            <p className="mt-2 text-lg font-medium">{call.booking.service}</p>
            <p className="wl-num text-mist-soft">{longDate(call.booking.date)} at {call.booking.time} · {call.booking.clinician}</p>
          </div>
        )}
        {call.escalation && (
          <div className={`mt-6 rounded-2xl border p-5 ${call.outcome === "emergency" ? "border-alert/40 bg-alert/8" : "border-warn/40 bg-warn/8"}`} data-testid="summary-escalation">
            <div className={`flex items-center gap-2 ${call.outcome === "emergency" ? "text-alert" : "text-warn"}`}><AlertTriangle className="size-4" /><span className="text-sm font-semibold">Staff action</span></div>
            <p className="mt-2 text-sm text-mist-soft">{call.escalation}</p>
          </div>
        )}

        <div className="mt-7 flex flex-wrap gap-2">
          <Button onClick={onRestart} data-testid="restart-call"><RotateCcw className="size-4" /> Try another call</Button>
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>See it in the dashboard</Link>
        </div>
      </div>

      <div className="wl-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line px-5 py-3">
          <Mail className="size-4 text-mist-dim" />
          <p className="text-sm font-semibold">The email the clinic receives</p>
        </div>
        <pre className="max-h-[460px] overflow-auto px-5 py-4 font-mono text-[12px] leading-relaxed text-mist-soft" data-testid="summary-email">{email}</pre>
      </div>
    </div>
  )
}
