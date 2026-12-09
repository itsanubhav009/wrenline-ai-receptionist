/** Wrenline mark: a soundwave that resolves into a single calm line. */
export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="11" fill="#0E1630" stroke="#1E2A4D" />
      <g stroke="#3EE6C4" strokeWidth="2.4" strokeLinecap="round">
        <path d="M9 20h1.5" />
        <path d="M15 14.5v11" />
        <path d="M20 11v18" opacity=".9" />
        <path d="M25 16v8" opacity=".7" />
        <path d="M30 19.5v1" opacity=".5" />
      </g>
    </svg>
  )
}

export function Wordmark({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark size={size} />
      <span style={{ fontSize: size * 0.6, fontWeight: 600, letterSpacing: "-0.03em" }} className="text-mist">Wrenline</span>
    </span>
  )
}
