"use client"

import { useEffect, useRef } from "react"

type State = "idle" | "listening" | "thinking" | "speaking"

/**
 * The voice orb. Draws to a canvas so the animation never triggers layout, and reads the
 * microphone level through the Web Audio API when the caller is speaking. With no microphone
 * (or no permission) it falls back to a gentle idle breath, so it always shows something true:
 * it never fakes a level it hasn't measured.
 */
export function VoiceOrb({ state, stream, size = 240 }: { state: State; stream: MediaStream | null; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const levelRef = useRef(0)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    if (!stream) {
      analyserRef.current = null
      return
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AC()
    ctxRef.current = ctx
    const src = ctx.createMediaStreamSource(stream)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    analyser.smoothingTimeConstant = 0.8
    src.connect(analyser)
    analyserRef.current = analyser
    return () => {
      analyser.disconnect()
      src.disconnect()
      void ctx.close()
      analyserRef.current = null
    }
  }, [stream])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = size * dpr
    canvas.height = size * dpr
    const g = canvas.getContext("2d")!
    g.scale(dpr, dpr)

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const bytes = new Uint8Array(256)
    let raf = 0
    let t = 0

    const draw = () => {
      t += reduced ? 0 : 0.016
      const analyser = analyserRef.current
      let target = 0
      if (analyser && state === "listening") {
        analyser.getByteTimeDomainData(bytes)
        let sum = 0
        for (let i = 0; i < bytes.length; i++) {
          const v = (bytes[i] - 128) / 128
          sum += v * v
        }
        target = Math.min(1, Math.sqrt(sum / bytes.length) * 4.5)
      } else if (state === "speaking") {
        target = 0.35 + Math.sin(t * 7) * 0.18 + Math.sin(t * 11.3) * 0.08
      } else if (state === "thinking") {
        target = 0.18 + Math.sin(t * 3.4) * 0.05
      } else {
        target = 0.1 + Math.sin(t * 1.5) * 0.03
      }
      levelRef.current += (target - levelRef.current) * 0.18
      const level = Math.max(0, levelRef.current)

      const cx = size / 2
      const cy = size / 2
      const base = size * 0.22
      g.clearRect(0, 0, size, size)

      // Outer halo
      const halo = g.createRadialGradient(cx, cy, base * 0.4, cx, cy, base * (1.9 + level * 1.1))
      halo.addColorStop(0, `rgba(62,230,196,${0.22 + level * 0.3})`)
      halo.addColorStop(1, "rgba(62,230,196,0)")
      g.fillStyle = halo
      g.beginPath()
      g.arc(cx, cy, base * (1.9 + level * 1.1), 0, Math.PI * 2)
      g.fill()

      // Two offset rings that breathe with the level
      for (const [i, alpha] of [[0, 0.5], [1, 0.28]] as const) {
        const r = base * (1.15 + i * 0.22) + level * size * (0.06 + i * 0.03)
        g.strokeStyle = `rgba(62,230,196,${alpha})`
        g.lineWidth = 1.5
        g.beginPath()
        for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
          const wobble = reduced ? 0 : Math.sin(a * (3 + i) + t * (1.6 + i * 0.7)) * (2 + level * 10)
          const rr = r + wobble
          const x = cx + Math.cos(a) * rr
          const y = cy + Math.sin(a) * rr
          if (a === 0) g.moveTo(x, y)
          else g.lineTo(x, y)
        }
        g.closePath()
        g.stroke()
      }

      // Core
      const core = g.createRadialGradient(cx - base * 0.2, cy - base * 0.25, base * 0.1, cx, cy, base)
      core.addColorStop(0, "rgba(140,255,232,0.95)")
      core.addColorStop(0.55, "rgba(62,230,196,0.85)")
      core.addColorStop(1, "rgba(17,112,95,0.75)")
      g.fillStyle = core
      g.beginPath()
      g.arc(cx, cy, base * (1 + level * 0.14), 0, Math.PI * 2)
      g.fill()

      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [size, state])

  const label = state === "listening" ? "Listening" : state === "speaking" ? "Speaking" : state === "thinking" ? "Thinking" : "Ready"
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <canvas ref={canvasRef} style={{ width: size, height: size }} aria-hidden="true" />
      <span className="sr-only" aria-live="polite">{label}</span>
    </div>
  )
}
