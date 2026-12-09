import Link from "next/link"
import { clinic, nav, product } from "@/lib/site"
import { Wordmark } from "./logo"

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-night-900">
      <div className="wl-container grid gap-10 py-14 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-mist-soft">An AI receptionist that answers the phone when your team can&rsquo;t, books from your real diary, and never pretends to be a clinician.</p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">Product</h2>
          <ul className="mt-3">
            {[...nav, { href: "/dashboard", label: "Dashboard" }].map((n) => (
              <li key={n.href}><Link href={n.href} className="inline-flex min-h-11 items-center text-sm text-mist-soft hover:text-mist">{n.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-aqua">Contact</h2>
          <ul className="mt-3">
            <li><a href={`mailto:${product.email}`} className="inline-flex min-h-11 items-center text-sm text-mist-soft hover:text-mist">{product.email}</a></li>
            <li className="flex min-h-11 items-center text-sm text-mist-dim">Demo clinic: {clinic.name}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="wl-container flex flex-col gap-3 py-6 text-xs text-mist-dim md:flex-row md:items-center md:justify-between">
          <p>Wrenline is a Boolean Works product · <a href="https://booleanworks.com" className="underline underline-offset-4 hover:text-mist-soft">booleanworks.com</a></p>
          <p>{clinic.name} and every call shown are sample content. Wrenline never gives medical advice.</p>
        </div>
      </div>
    </footer>
  )
}
