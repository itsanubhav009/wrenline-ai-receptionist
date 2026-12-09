"use client"

import { useSyncExternalStore } from "react"

/**
 * Tiny browser store over localStorage / sessionStorage.
 * Snapshots are cached by raw string so useSyncExternalStore gets stable references,
 * and the server snapshot is always the fallback (no hydration mismatch).
 */
const EVENT = "wl-store"

export function createStore<T>(key: string, fallback: T, area: "local" | "session" = "local") {
  let lastRaw: string | null | undefined
  let lastValue: T = fallback

  const storage = () => (typeof window === "undefined" ? null : area === "local" ? window.localStorage : window.sessionStorage)

  function get(): T {
    const s = storage()
    if (!s) return fallback
    let raw: string | null = null
    try {
      raw = s.getItem(key)
    } catch {
      return fallback
    }
    if (raw === lastRaw) return lastValue
    lastRaw = raw
    try {
      lastValue = raw == null ? fallback : (JSON.parse(raw) as T)
    } catch {
      lastValue = fallback
    }
    return lastValue
  }

  function set(next: T | ((prev: T) => T)) {
    const value = typeof next === "function" ? (next as (prev: T) => T)(get()) : next
    try {
      storage()?.setItem(key, JSON.stringify(value))
    } catch {
      /* storage full or blocked: keep working in memory for this view */
      lastRaw = undefined
      lastValue = value
    }
    window.dispatchEvent(new CustomEvent(EVENT, { detail: key }))
  }

  function subscribe(cb: () => void) {
    const onCustom = (e: Event) => {
      if ((e as CustomEvent).detail === key) cb()
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) cb()
    }
    window.addEventListener(EVENT, onCustom)
    window.addEventListener("storage", onStorage)
    return () => {
      window.removeEventListener(EVENT, onCustom)
      window.removeEventListener("storage", onStorage)
    }
  }

  function useValue(): T {
    return useSyncExternalStore(subscribe, get, () => fallback)
  }

  return { get, set, subscribe, useValue, key }
}

/** True only after hydration on the client. */
const noop = () => () => {}
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false)
}

/** Today's date as YYYY-MM-DD in the visitor's time zone, or null during SSR. */
let todayCache: string | null = null
function todayISO() {
  const d = new Date()
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  if (iso !== todayCache) todayCache = iso
  return todayCache
}
export function useToday(): string | null {
  return useSyncExternalStore(noop, todayISO, () => null)
}

/** prefers-reduced-motion, false on the server and first paint. */
function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}
export function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false)
}
