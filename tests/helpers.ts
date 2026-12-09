import { expect, type Page } from "@playwright/test"

/** Starts the demo call and sends one line as the caller, returning the receptionist's reply. */
export async function startCall(page: Page) {
  await page.goto("/#demo")
  await page.getByTestId("start-call").click()
  await page.getByTestId("type-input").waitFor()
}

export async function say(page: Page, text: string) {
  const before = await page.getByTestId("turn-agent").count()
  await page.getByTestId("type-input").fill(text)
  await page.getByTestId("send").click()
  await expect(page.getByTestId("turn-agent")).toHaveCount(before + 1, { timeout: 15_000 })
  return (await page.getByTestId("turn-agent").last().innerText()).replace(/^RECEPTIONIST\s*/i, "").trim()
}
