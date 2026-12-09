"use client"

import { useSyncExternalStore } from "react"

/**
 * Thin wrappers over the browser speech APIs. Both are optional: the demo falls back to
 * typing when recognition is missing, and simply stays silent when synthesis is missing.
 */
type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: { resultIndex: number; results: { isFinal: boolean; 0: { transcript: string } }[] & { length: number } }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

function recognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const speechRecognitionAvailable = () => recognitionCtor() !== null
export const speechSynthesisAvailable = () => typeof window !== "undefined" && "speechSynthesis" in window

export function createRecognition(onFinal: (text: string) => void, onInterim: (text: string) => void, onError: (err: string) => void) {
  const Ctor = recognitionCtor()
  if (!Ctor) return null
  const rec = new Ctor()
  rec.continuous = false
  rec.interimResults = true
  rec.lang = "en-GB"
  rec.onresult = (e) => {
    let interim = ""
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) onFinal(r[0].transcript.trim())
      else interim += r[0].transcript
    }
    if (interim) onInterim(interim)
  }
  rec.onerror = (e) => onError(e.error)
  return rec
}

/** Speaks the reply, preferring a British English voice. Resolves when it finishes or is cut off. */
export function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!speechSynthesisAvailable()) return resolve()
    try {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      const voices = window.speechSynthesis.getVoices()
      const pick = voices.find((v) => /en-GB/i.test(v.lang) && /female|Serena|Kate|Sonia/i.test(v.name)) ?? voices.find((v) => /en-GB/i.test(v.lang)) ?? voices.find((v) => /^en/i.test(v.lang))
      if (pick) u.voice = pick
      u.rate = 1.04
      u.pitch = 1.0
      u.onend = () => resolve()
      u.onerror = () => resolve()
      window.speechSynthesis.speak(u)
      // Safari sometimes drops onend; resolve on a generous timer as well.
      setTimeout(resolve, Math.min(20000, 1200 + text.length * 70))
    } catch {
      resolve()
    }
  })
}

/**
 * Capability hooks. The server snapshot is false, so the first client render matches the HTML
 * and the real answer arrives on hydration without a setState-in-effect.
 */
const noSubscribe = () => () => {}
export const useSpeechRecognition = () => useSyncExternalStore(noSubscribe, speechRecognitionAvailable, () => false)
export const useSpeechSynthesis = () => useSyncExternalStore(noSubscribe, speechSynthesisAvailable, () => false)

export const stopSpeaking = () => { if (speechSynthesisAvailable()) window.speechSynthesis.cancel() }
