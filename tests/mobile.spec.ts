import { expect, test } from "@playwright/test"
import { say, startCall } from "./helpers"

const pages = ["/", "/dashboard"]

for (const width of [360, 390]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const p of pages) {
      await page.goto(p)
      await page.waitForLoadState("networkidle")
      const sw = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(sw, `${p} at ${width}px`).toBeLessThanOrEqual(width)
    }
  })
}

test("tap targets are at least 44px", async ({ page }) => {
  for (const p of ["/", "/dashboard"]) {
    await page.goto(p)
    await page.waitForLoadState("networkidle")
    const small = await page.evaluate(() =>
      [...document.querySelectorAll("main a, main button, header a, header button")]
        .filter((el) => {
          const r = el.getBoundingClientRect()
          const cs = getComputedStyle(el)
          if (r.width === 0 || cs.visibility === "hidden" || el.closest("[aria-hidden='true']")) return false
          const block = el.closest("p, li, dd")
          if (el.tagName === "A" && block && block.textContent !== el.textContent) return false
          return r.height < 43.5 && r.width < 43.5
        })
        .map((el) => `${el.tagName} ${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`),
    )
    expect(small, p).toEqual([])
  }
})

test("mobile: menu and a full call", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "Open menu" }).click()
  await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Dashboard" }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await startCall(page)
  const reply = await say(page, "Are you taking NHS patients?")
  expect(reply).toMatch(/NHS list/i)
  await page.getByTestId("hang-up").click()
  await expect(page.getByTestId("call-summary")).toBeVisible()
})
