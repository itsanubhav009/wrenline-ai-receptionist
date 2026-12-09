import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { SiteFooter } from "@/components/site/footer"
import { SiteHeader } from "@/components/site/header"
import { siteUrl } from "@/lib/site"
import "./globals.css"

const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" })

const title = "Wrenline · AI voice receptionist for clinics"
const description = "Answers the phone, books from your real diary and escalates what it shouldn't handle. Talk to it in your browser."

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s · Wrenline" },
  description,
  applicationName: "Wrenline",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Wrenline", title, description, images: [{ url: "/og.png", width: 1200, height: 630, alt: "Wrenline AI voice receptionist" }] },
  icons: { icon: "/icon.svg" },
}

export const viewport: Viewport = { themeColor: "#0A0F1F" }

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${geist.variable} ${geistMono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-aqua focus:px-5 focus:py-3 focus:font-semibold focus:text-night-900">Skip to content</a>
        <SiteHeader />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  )
}
