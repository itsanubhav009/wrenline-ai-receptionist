"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Menu, X } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { nav } from "@/lib/site"
import { Wordmark } from "./logo"

export function SiteHeader() {
  const pathname = usePathname()
  const [openFor, setOpenFor] = useState<string | null>(null)
  const open = openFor === pathname
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => { document.body.style.overflow = "" }
  }, [open])

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-night-800/85 backdrop-blur">
      <div className="wl-container flex h-[72px] items-center justify-between gap-6">
        <Link href="/" aria-label="Wrenline home"><Wordmark /></Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm text-mist-soft transition-colors hover:bg-night-700 hover:text-mist">{n.label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <Link href="/dashboard" className={buttonVariants({ variant: pathname.startsWith("/dashboard") ? "default" : "outline", size: "sm" })}>Dashboard</Link>
          <Link href="/#demo" className={buttonVariants({ size: "sm" })}>Talk to it</Link>
        </div>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpenFor(open ? null : pathname)}>
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>
      </div>

      {open && (
        <div className="fixed inset-0 top-[72px] z-50 bg-night-900/95 backdrop-blur md:hidden">
          <nav aria-label="Mobile" className="wl-container flex flex-col py-4">
            {[{ href: "/", label: "Home" }, ...nav, { href: "/dashboard", label: "Dashboard" }].map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpenFor(null)} className="flex min-h-14 items-center border-b border-line text-lg">{n.label}</Link>
            ))}
            <Link href="/#demo" onClick={() => setOpenFor(null)} className={buttonVariants({ size: "lg", className: "mt-6" })}>Talk to it</Link>
          </nav>
        </div>
      )}
    </header>
  )
}
