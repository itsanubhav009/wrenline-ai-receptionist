import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="wl-container py-28 text-center md:py-40">
      <p className="wl-eyebrow">404</p>
      <h1 className="mt-4 text-[40px] md:text-[60px]">Line disconnected.</h1>
      <p className="mt-4 text-lg text-mist-soft">That page isn&rsquo;t here. Try the demo or the dashboard.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/#demo" className={buttonVariants({ size: "lg" })}>Talk to it</Link>
        <Link href="/dashboard" className={buttonVariants({ variant: "outline", size: "lg" })}>Dashboard</Link>
      </div>
    </div>
  )
}
