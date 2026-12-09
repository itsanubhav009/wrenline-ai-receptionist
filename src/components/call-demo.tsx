"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Mic, MicOff, Phone, PhoneOff, Send, Volume2, VolumeX } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { VoiceOrb } from "@/components/voice-orb"
import { CallSummary } from "@/components/call-summary"
import { localCalls, newCallId, type CallRecord, type Outcome, type Turn } from "@/lib/calls"
import { clinic } from "@/lib/site"
import { createRecognition, speak, stopSpeaking, useSpeechRecognition, useSpeechSynthesis } from "@/lib/speech"
import { useToday } from "@/lib/store"
import { cn } from "@/lib/utils"

type Phase = "idle" | "listening" | "thinking" | "speaking"
type Reply = { text: string; toolCalls: { name: string; input: Record<string, unknown>; result: string }[]; outcome?: string; booking?: Record<string, unknown>; mode?: string }

const GREETING = "Good morning, Northgate Dental. How can I help?"

const SUGGESTIONS = [
  "I've had toothache since last night, can I be seen?",
  "Is there anywhere to park?",
  "How much is a check-up?",
  "Are you taking NHS patients?",
]

export function CallDemo() {
  const today = useToday()
  const [started, setStarted] = useState(false)
  const [phase, setPhase] = useState<Phase>("idle")
  const [turns, setTurns] = useState<Turn[]>([])
  const [interim, setInterim] = useState("")
  const [typed, setTyped] = useState("")
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [voiceOn, setVoiceOn] = useState(true)
  const [micError, setMicError] = useState<string | null>(null)
  const [tools, setTools] = useState<Reply["toolCalls"]>([])
  const [mode, setMode] = useState<string>("demo")
  const [ended, setEnded] = useState<CallRecord | null>(null)
  const recRef = useRef<ReturnType<typeof createRecognition>>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const startedAt = useRef<number>(0)
  const canSpeak = useSpeechRecognition()
  const canHear = useSpeechSynthesis()

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" })
  }, [turns, interim])

  const say = useCallback(async (text: string) => {
    if (!voiceOn) return
    setPhase("speaking")
    await speak(text)
  }, [voiceOn])

  const send = useCallback(async (text: string) => {
    if (!text.trim() || !today) return
    const next: Turn[] = [...turns, { role: "caller", text: text.trim(), at: new Date().toISOString() }]
    setTurns(next)
    setInterim("")
    setPhase("thinking")
    try {
      const res = await fetch("/api/receptionist", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ turns: next.map((t) => ({ role: t.role, text: t.text })), today }),
      })
      const reply = (await res.json()) as Reply & { error?: string }
      if (reply.error) throw new Error(reply.error)
      setMode(reply.mode ?? "demo")
      if (reply.toolCalls?.length) setTools((prev) => [...prev, ...reply.toolCalls])
      const clean = reply.text.replace(/\s*\[service:[a-z-]+\]\s*/g, " ").trim()
      setTurns((prev) => [...prev, { role: "agent", text: clean, at: new Date().toISOString() }])
      await say(clean)
      if (reply.outcome === "emergency") { setPhase("idle"); return }
    } catch {
      setTurns((prev) => [...prev, { role: "agent", text: "Sorry, I didn't catch that. Could you say it again?", at: new Date().toISOString() }])
    }
    setPhase("idle")
  }, [turns, today, say])

  async function start() {
    startedAt.current = Date.now()
    setStarted(true)
    setTurns([{ role: "agent", text: GREETING, at: new Date().toISOString() }])
    setEnded(null)
    setTools([])
    await say(GREETING)
    setPhase("idle")
  }

  async function listen() {
    setMicError(null)
    if (!canSpeak) { setMicError("This browser doesn't support speech recognition. Type instead."); return }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      setStream(s)
    } catch {
      setMicError("Microphone permission was refused, so the orb won't show your level. You can still speak or type.")
    }
    stopSpeaking()
    const rec = createRecognition(
      (final) => { setPhase("thinking"); void send(final) },
      (text) => setInterim(text),
      (err) => { setMicError(err === "no-speech" ? "I didn't hear anything. Try again." : `Microphone error: ${err}`); setPhase("idle") },
    )
    if (!rec) return
    recRef.current = rec
    rec.onend = () => setPhase((p) => (p === "listening" ? "idle" : p))
    setPhase("listening")
    rec.start()
  }

  function stopListening() {
    recRef.current?.stop()
    setPhase("idle")
  }

  function hangUp() {
    stopSpeaking()
    recRef.current?.abort()
    stream?.getTracks().forEach((t) => t.stop())
    setStream(null)
    const lastTool = [...tools].reverse().find((t) => t.name === "book" || t.name === "reschedule")
    const emergency = tools.some((t) => String(t.result).includes("EMERGENCY"))
    const escalated = tools.some((t) => t.name === "take_message")
    const outcome: Outcome = emergency ? "emergency" : lastTool ? (lastTool.name === "book" ? "booked" : "rescheduled") : escalated ? "escalated" : turns.length > 1 ? "answered" : "missed"
    const booking = lastTool ? (() => {
      const m = String(lastTool.result).match(/Booked: (.+?) on (.+?) at (\d{2}:\d{2}) with (.+?) for/)
      const r = String(lastTool.result).match(/Moved to (.+?) at (\d{2}:\d{2}) with (.+?)\./)
      if (m) return { service: m[1], date: m[2], time: m[3], clinician: m[4] }
      if (r) return { service: "Appointment", date: r[1], time: r[2], clinician: r[3] }
      return undefined
    })() : undefined
    const record: CallRecord = {
      id: newCallId(), at: new Date(startedAt.current).toISOString(), channel: canSpeak ? "voice" : "chat",
      reason: turns.find((t) => t.role === "caller")?.text.slice(0, 120) ?? "No reason given",
      outcome, durationSec: Math.max(5, Math.round((Date.now() - startedAt.current) / 1000)), turns,
      booking, escalation: emergency ? "Emergency phrase detected. Caller told to ring 999; staff alerted." : escalated ? "Message left for the practice team." : undefined,
    }
    localCalls.set((prev) => [record, ...prev])
    setEnded(record)
    setStarted(false)
    setPhase("idle")
  }

  if (ended) {
    return <CallSummary call={ended} onRestart={() => { setEnded(null); setTurns([]); setTools([]) }} />
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]" data-testid="call-demo">
      <div className="wl-card flex flex-col items-center p-6 text-center md:p-8">
        <Badge tone={mode === "live" ? "aqua" : "quiet"} className="self-start">
          {mode === "live" ? "Claude + practice tools" : mode === "fallback" ? "Fallback engine" : "Demo engine"}
        </Badge>
        <div className="mt-4"><VoiceOrb state={phase} stream={stream} size={232} /></div>
        <p className="mt-2 text-sm font-medium text-mist-soft" data-testid="orb-state">
          {phase === "listening" ? "Listening…" : phase === "thinking" ? "Thinking…" : phase === "speaking" ? "Speaking…" : started ? "Your turn" : "Not connected"}
        </p>
        <p className="mt-1 text-xs text-mist-dim">{clinic.name} · {clinic.phoneDisplay}</p>

        {!started ? (
          <Button size="lg" className="mt-6 w-full" onClick={start} data-testid="start-call"><Phone className="size-4" /> Start the call</Button>
        ) : (
          <div className="mt-6 grid w-full gap-2">
            {canSpeak ? (
              phase === "listening"
                ? <Button size="lg" variant="outline" onClick={stopListening} data-testid="stop-listening"><MicOff className="size-4" /> Stop</Button>
                : <Button size="lg" onClick={listen} disabled={phase === "thinking"} data-testid="talk"><Mic className="size-4" /> Hold to talk</Button>
            ) : (
              <p className="rounded-xl border border-line bg-night-700/60 px-4 py-3 text-xs text-mist-soft">This browser has no speech recognition. Type below instead.</p>
            )}
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="flex-1" onClick={() => { setVoiceOn((v) => { if (v) stopSpeaking(); return !v }) }} data-testid="toggle-voice">
                {voiceOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />} {voiceOn ? "Voice on" : "Voice off"}
              </Button>
              <Button variant="danger" size="sm" className="flex-1" onClick={hangUp} data-testid="hang-up"><PhoneOff className="size-4" /> End call</Button>
            </div>
          </div>
        )}
        {micError && <p className="mt-3 text-xs text-warn" role="status">{micError}</p>}
        {!canHear && started && <p className="mt-2 text-xs text-mist-dim">This browser can&rsquo;t speak the replies, so they&rsquo;re text only.</p>}
      </div>

      <div className="wl-card flex min-h-[430px] flex-col p-0">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <p className="text-sm font-semibold">Live transcript</p>
          {tools.length > 0 && <Badge tone="aqua" data-testid="tool-count">{tools.length} tool {tools.length === 1 ? "call" : "calls"}</Badge>}
        </div>
        <div ref={logRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4" data-testid="transcript">
          {turns.length === 0 && <p className="text-sm text-mist-dim">Start the call and the transcript appears here, with every tool the receptionist uses.</p>}
          {turns.map((t, i) => (
            <div key={i} className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm", t.role === "agent" ? "bg-night-600/70 text-mist" : "ml-auto bg-aqua/15 text-mist")} data-testid={`turn-${t.role}`}>
              <span className="mb-0.5 block text-[11px] font-semibold uppercase tracking-wider text-mist-dim">{t.role === "agent" ? "Receptionist" : "You"}</span>
              {t.text}
            </div>
          ))}
          {interim && <div className="ml-auto max-w-[85%] rounded-2xl bg-aqua/8 px-4 py-2.5 text-sm italic text-mist-soft">{interim}</div>}
          {tools.length > 0 && (
            <ul className="space-y-1.5 border-t border-line-soft pt-3" data-testid="tool-log">
              {tools.map((t, i) => (
                <li key={i} className="font-mono text-[11px] leading-relaxed text-mist-dim">
                  <span className="text-aqua">{t.name}</span>({Object.entries(t.input).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")}) → {t.result.split("\n")[0].slice(0, 110)}
                </li>
              ))}
            </ul>
          )}
        </div>
        {started && (
          <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); void send(typed); setTyped("") }}>
            <label htmlFor="say" className="sr-only">Type what you would say</label>
            <input id="say" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Or type what you'd say…"
              className="min-h-11 flex-1 rounded-full border border-line bg-night-800 px-4 text-sm text-mist placeholder:text-mist-dim focus:outline-2 focus:outline-aqua" data-testid="type-input" />
            <Button type="submit" size="icon" aria-label="Send" disabled={!typed.trim() || phase === "thinking"} data-testid="send"><Send className="size-4" /></Button>
          </form>
        )}
        {started && turns.length <= 1 && (
          <div className="flex flex-wrap gap-2 px-3 pb-3">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => void send(s)} className="rounded-full border border-line px-3 py-1.5 text-xs text-mist-soft transition-colors hover:border-aqua/60 hover:text-mist" data-testid="suggestion">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
