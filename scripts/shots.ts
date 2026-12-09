/**
 * Screenshots, walkthrough video and cover images.
 *   BASE_URL=https://wrenline-ai-receptionist.vercel.app pnpm shots
 *   pnpm shots compose   (re-compose covers from existing screenshots)
 */
import { chromium, type Browser, type Page } from "@playwright/test"
import { copyFile, mkdir, readdir, rename, rm } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { execFileSync } from "node:child_process"

const BASE = process.env.BASE_URL ?? "http://localhost:3900"
const ROOT = process.cwd()
const OUT = path.join(ROOT, "screenshots")
const UPWORK = path.join(ROOT, "upwork")

async function go(page: Page, url: string) {
  for (let i = 1; ; i++) {
    try { await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 }); return } catch (e) { if (i >= 3) throw e; await page.waitForTimeout(1500) }
  }
}
async function prep(page: Page, scroll = true) {
  await page.waitForLoadState("networkidle", { timeout: 60_000 }).catch(() => {})
  await page.addStyleTag({ content: "nextjs-portal{display:none!important} *{caret-color:transparent!important}" })
  await page.evaluate(() => document.fonts.ready)
  if (scroll) {
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 110)) }
      window.scrollTo(0, 0)
    })
    await page.waitForLoadState("networkidle").catch(() => {})
  }
  await page.waitForTimeout(700)
}
const shot = async (page: Page, name: string, full = false) => { await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full }); console.log("  ✓", name) }
const scrollTo = async (page: Page, selector: string, offset = 90) => {
  await page.locator(selector).first().evaluate((el, o) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o), offset)
  await page.waitForTimeout(600)
}

async function say(page: Page, text: string) {
  const before = await page.getByTestId("turn-agent").count()
  await page.getByTestId("type-input").fill(text)
  await page.getByTestId("send").click()
  await page.getByTestId("turn-agent").nth(before).waitFor({ timeout: 20_000 })
  await page.waitForTimeout(500)
}

/** Runs the demo call up to a named point so each screenshot shows a real conversation. */
async function call(page: Page, upTo: "start" | "offered" | "booked" | "emergency" | "summary") {
  // Navigate to the root, not /#demo: a hash-only change does not reload the page.
  await go(page, `${BASE}/`)
  await prep(page, false)
  await scrollTo(page, "#demo", 72)
  await page.getByTestId("start-call").click()
  await page.getByTestId("type-input").waitFor()
  if (upTo === "start") return
  if (upTo === "emergency") {
    await say(page, "My face has swollen up and I'm struggling to breathe")
    return
  }
  await say(page, "I've had toothache since last night, can I be seen?")
  if (upTo === "offered") return
  await say(page, "Yes please, I'm Marta Kowalczyk")
  if (upTo === "booked") return
  await page.getByTestId("hang-up").click()
  await page.getByTestId("call-summary").waitFor()
  await page.waitForTimeout(600)
}

async function desktop(browser: Browser) {
  console.log("desktop")
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" })
  const page = await ctx.newPage()
  await go(page, BASE + "/")
  await prep(page)
  await shot(page, "desktop-home")
  await shot(page, "desktop-home-full", true)
  await scrollTo(page, "#how", 72)
  await shot(page, "desktop-how")

  await call(page, "start")
  await shot(page, "desktop-demo-idle")
  await call(page, "offered")
  await shot(page, "desktop-demo-offered")
  await call(page, "booked")
  await shot(page, "desktop-demo-booked")
  await call(page, "emergency")
  await shot(page, "desktop-demo-emergency")
  await call(page, "summary")
  await shot(page, "desktop-demo-summary")

  await go(page, BASE + "/dashboard")
  await prep(page, false)
  await shot(page, "desktop-dashboard")
  await page.getByTestId("open-call").first().click()
  await page.getByTestId("call-drawer").waitFor()
  await page.waitForTimeout(500)
  await shot(page, "desktop-dashboard-transcript")
  await page.keyboard.press("Escape")
  await page.mouse.click(20, 400)
  await page.waitForTimeout(300)
  await page.getByTestId("tab-knowledge").click()
  await page.waitForTimeout(500)
  await shot(page, "desktop-dashboard-knowledge")
  await page.getByTestId("tab-rules").click()
  await page.waitForTimeout(500)
  await shot(page, "desktop-dashboard-rules")
  await ctx.close()
}

async function mobile(browser: Browser) {
  console.log("mobile")
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: "reduce",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  })
  const page = await ctx.newPage()
  await go(page, BASE + "/")
  await prep(page, false)
  await shot(page, "mobile-home")
  await call(page, "offered")
  await shot(page, "mobile-demo-offered")
  await call(page, "booked")
  await shot(page, "mobile-demo-booked")
  await call(page, "summary")
  await shot(page, "mobile-demo-summary")
  await go(page, BASE + "/dashboard")
  await prep(page, false)
  await shot(page, "mobile-dashboard")
  await ctx.close()
}

async function video(browser: Browser) {
  console.log("video")
  for (const u of ["/", "/dashboard"]) await fetch(BASE + u).catch(() => {})
  const dir = path.join(OUT, "_video")
  await rm(dir, { recursive: true, force: true })
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, recordVideo: { dir, size: { width: 780, height: 1688 } } })
  const page = await ctx.newPage()
  const pause = (ms: number) => page.waitForTimeout(ms)
  await page.goto(BASE + "/", { waitUntil: "load" })
  await pause(1900)
  await page.evaluate(() => document.querySelector("#demo")?.scrollIntoView({ behavior: "smooth" }))
  await pause(1600)
  await page.getByTestId("start-call").tap()
  await page.getByTestId("type-input").waitFor()
  await pause(1300)
  await page.getByTestId("type-input").pressSequentially("I've had toothache since last night, can I be seen?", { delay: 22 })
  await page.getByTestId("send").tap()
  await pause(2200)
  await page.getByTestId("type-input").pressSequentially("Yes please, I'm Marta Kowalczyk", { delay: 22 })
  await page.getByTestId("send").tap()
  await pause(2600)
  await page.getByTestId("hang-up").tap()
  await page.getByTestId("call-summary").waitFor()
  await pause(2400)
  await page.goto(BASE + "/dashboard", { waitUntil: "load" })
  await pause(1800)
  await page.getByTestId("open-call").first().tap()
  await page.getByTestId("call-drawer").waitFor()
  await pause(2400)
  await ctx.close()
  const file = (await readdir(dir)).find((f) => f.endsWith(".webm"))
  if (file) await rename(path.join(dir, file), path.join(OUT, "walkthrough.webm"))
  await rm(dir, { recursive: true, force: true })
  console.log("  ✓ walkthrough.webm")
  fitVideo(path.join(OUT, "walkthrough.webm"), 29)
  try {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(OUT, "walkthrough.webm"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", path.join(OUT, "walkthrough.mp4")])
    console.log("  ✓ walkthrough.mp4")
  } catch { console.log("  - ffmpeg not found, skipped mp4") }
}

function fitVideo(file: string, maxSeconds: number) {
  try {
    const d = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim())
    console.log(`  · raw length ${d.toFixed(1)}s`)
    if (!(d > maxSeconds)) return
    const tmp = file.replace(/\.webm$/, ".fit.webm")
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-filter:v", `setpts=PTS*${(maxSeconds / d).toFixed(4)}`, "-an", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "34", "-row-mt", "1", tmp])
    execFileSync("mv", [tmp, file])
    console.log(`  ✓ walkthrough sped up ${d.toFixed(1)}s → ${maxSeconds}s`)
  } catch { console.log("  - ffmpeg/ffprobe not found, video length not adjusted") }
}

async function compose(browser: Browser) {
  console.log("compose")
  const html = pathToFileURL(path.join(ROOT, "scripts", "cover.html")).href
  const jobs: { mode: string; out: string; w: number; h: number; q?: Record<string, string> }[] = [
    { mode: "cover", out: path.join(OUT, "cover.png"), w: 1600, h: 1200 },
    { mode: "fiverr", out: path.join(OUT, "fiverr.png"), w: 1280, h: 769 },
    { mode: "og", out: path.join(ROOT, "public", "og.png"), w: 1200, h: 630 },
    { mode: "dribbble", out: path.join(OUT, "dribbble.png"), w: 1600, h: 1200 },
    { mode: "frame", out: path.join(UPWORK, "02-live-demo.png"), w: 1600, h: 1200, q: { shot: "desktop-demo-booked", code: "02", title: "Talk to it in the browser", sub: "Web Speech in, a tool-calling receptionist in the middle, speech out. Every tool call is shown as it happens." } },
    { mode: "frame", out: path.join(UPWORK, "03-safety.png"), w: 1600, h: 1200, q: { shot: "desktop-demo-emergency", code: "03", title: "It never plays doctor", sub: "Emergency phrases are caught in code before the model is asked anything: the caller is sent to 999 and staff are alerted." } },
    { mode: "frame", out: path.join(UPWORK, "04-call-summary.png"), w: 1600, h: 1200, q: { shot: "desktop-demo-summary", code: "04", title: "The call, written up before they hang up", sub: "Reason, outcome, the booked slot and the full transcript, in the email the clinic actually receives." } },
    { mode: "frame", out: path.join(UPWORK, "05-dashboard.png"), w: 1600, h: 1200, q: { shot: "desktop-dashboard", code: "05", title: "Every call, with the outcome", sub: "Filter by outcome, open any transcript, and see which calls needed a person." } },
    { mode: "frame", out: path.join(UPWORK, "06-knowledge.png"), w: 1600, h: 1200, q: { shot: "desktop-dashboard-knowledge", code: "06", title: "Your answers, editable", sub: "The receptionist answers only from this knowledge base. Anything else becomes a message for the team." } },
  ]
  for (const j of jobs) {
    const ctx = await browser.newContext({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    await page.goto(`${html}?${new URLSearchParams({ mode: j.mode, ...(j.q ?? {}) })}`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => [...document.images].every((i) => i.complete))
    await page.waitForTimeout(400)
    await page.screenshot({ path: j.out })
    await ctx.close()
    console.log("  ✓", path.relative(ROOT, j.out))
  }
  await copyFile(path.join(OUT, "cover.png"), path.join(UPWORK, "01-cover.png"))
}

async function main() {
  const only = process.argv[2]
  const browser = await chromium.launch()
  await mkdir(OUT, { recursive: true })
  await mkdir(UPWORK, { recursive: true })
  if (!only || only === "screens") { await desktop(browser); await mobile(browser) }
  if (!only || only === "video") await video(browser)
  if (!only || only === "compose") await compose(browser)
  await browser.close()
}
main().catch((e) => { console.error(e); process.exit(1) })
