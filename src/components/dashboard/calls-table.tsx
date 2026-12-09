"use client"

import { useState } from "react"
import { ChevronRight, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { outcomeLabel, type CallRecord, type Outcome } from "@/lib/calls"
import { longDate } from "@/lib/slots"
import { cn } from "@/lib/utils"

type Tone = "aqua" | "alert" | "warn" | "quiet" | "neutral"
const tone = (o: Outcome): Tone => (o === "booked" || o === "rescheduled" ? "aqua" : o === "emergency" ? "alert" : o === "escalated" ? "warn" : o === "missed" ? "quiet" : "neutral")
const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })

export function CallsTable({ calls }: { calls: CallRecord[] }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [filter, setFilter] = useState<"all" | Outcome>("all")
  const rows = calls.filter((c) => filter === "all" || c.outcome === filter)
  const open = calls.find((c) => c.id === openId)

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter calls by outcome">
        {(["all", "booked", "answered", "escalated", "emergency", "missed"] as const).map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} data-testid="outcome-filter" data-value={f}
            className={cn("min-h-9 rounded-full px-3.5 text-[13px] font-medium transition-colors", filter === f ? "bg-aqua text-night-900" : "border border-line text-mist-soft hover:border-aqua/50 hover:text-mist")}>
            {f === "all" ? "All calls" : outcomeLabel[f]}
          </button>
        ))}
      </div>

      <div className="relative mt-5 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[640px] text-sm" data-testid="calls-table">
          <caption className="sr-only">Recent calls</caption>
          <thead>
            <tr className="border-b border-line bg-night-700/50 text-left text-[11px] uppercase tracking-wider text-mist-dim">
              <th scope="col" className="px-4 py-3 font-semibold">When</th>
              <th scope="col" className="px-4 py-3 font-semibold">Reason</th>
              <th scope="col" className="px-4 py-3 font-semibold">Outcome</th>
              <th scope="col" className="px-4 py-3 font-semibold">Length</th>
              <th scope="col" className="px-4 py-3 font-semibold">Transcript</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-line-soft last:border-0 hover:bg-night-700/40" data-testid="call-row" data-id={c.id}>
                <td className="whitespace-nowrap px-4 py-3 text-mist-soft">
                  <span className="wl-num">{time.format(new Date(c.at))}</span>
                  <span className="wl-num mt-0.5 block text-[11px] text-mist-dim">{c.id}</span>
                </td>
                <td className="px-4 py-3"><span className="line-clamp-2 max-w-sm">{c.reason}</span>{c.callerName && c.callerName !== "Unknown" && <span className="mt-0.5 block text-[11px] text-mist-dim">{c.callerName}</span>}</td>
                <td className="px-4 py-3"><Badge tone={tone(c.outcome)} data-testid="call-outcome">{outcomeLabel[c.outcome]}</Badge></td>
                <td className="wl-num whitespace-nowrap px-4 py-3 text-mist-soft">{Math.floor(c.durationSec / 60)}m {c.durationSec % 60}s</td>
                <td className="px-4 py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => setOpenId(c.id)} data-testid="open-call">Transcript <ChevronRight className="size-3.5" /></Button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-mist-dim">No calls with that outcome.</td></tr>}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-night-900/70 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Call ${open.id}`}
          onClick={(e) => { if (e.target === e.currentTarget) setOpenId(null) }} data-testid="call-drawer">
          <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-line bg-night-800">
            <div className="sticky top-0 flex items-start justify-between gap-4 border-b border-line bg-night-800 px-5 py-4">
              <div>
                <p className="wl-num text-xs text-mist-dim">{open.id} · {time.format(new Date(open.at))}</p>
                <h3 className="mt-1 text-lg">{open.reason}</h3>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setOpenId(null)} aria-label="Close transcript"><X className="size-5" /></Button>
            </div>
            <div className="space-y-4 px-5 py-5">
              <div className="flex flex-wrap gap-2">
                <Badge tone={tone(open.outcome)}>{outcomeLabel[open.outcome]}</Badge>
                <Badge tone="quiet">{open.channel === "voice" ? "Voice" : "Chat"}</Badge>
                <Badge tone="quiet" className="wl-num">{Math.floor(open.durationSec / 60)}m {open.durationSec % 60}s</Badge>
              </div>
              {open.booking && (
                <div className="rounded-2xl border border-aqua/30 bg-aqua/8 p-4" data-testid="drawer-booking">
                  <p className="text-sm font-semibold text-aqua">Appointment made</p>
                  <p className="mt-1 text-sm">{open.booking.service}</p>
                  <p className="wl-num text-sm text-mist-soft">{longDate(open.booking.date)} at {open.booking.time} · {open.booking.clinician}</p>
                </div>
              )}
              {open.escalation && (
                <div className={cn("rounded-2xl border p-4", open.outcome === "emergency" ? "border-alert/40 bg-alert/8" : "border-warn/40 bg-warn/8")} data-testid="drawer-escalation">
                  <p className={cn("text-sm font-semibold", open.outcome === "emergency" ? "text-alert" : "text-warn")}>Staff action</p>
                  <p className="mt-1 text-sm text-mist-soft">{open.escalation}</p>
                </div>
              )}
              <div className="space-y-3">
                {open.turns.map((t, i) => (
                  <div key={i} className={cn("max-w-[88%] rounded-2xl px-4 py-2.5 text-sm", t.role === "agent" ? "bg-night-600/70" : "ml-auto bg-aqua/15")}>
                    <span className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wider text-mist-dim">{t.role === "agent" ? "Receptionist" : "Caller"}</span>
                    {t.text}
                  </div>
                ))}
                {open.turns.length === 0 && <p className="text-sm text-mist-dim">The caller hung up before speaking.</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
