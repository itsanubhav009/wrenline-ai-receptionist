import { expect, test } from "@playwright/test"
import { say, startCall } from "./helpers"

test("landing: indexable product page with honest footer", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("bottleneck")
  // Wrenline is a product, not a sample business, so it is deliberately indexable.
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
  await expect(page.getByText("Wrenline is a Boolean Works product")).toBeVisible()
  await expect(page.getByText(/sample content. Wrenline never gives medical advice/)).toBeVisible()
  await expect(page.getByTestId("call-demo")).toBeVisible()
})

test("demo: books an appointment from the real diary", async ({ page }) => {
  await startCall(page)
  const offer = await say(page, "I've had toothache since last night, can I be seen?")
  expect(offer).toMatch(/emergency appointment/i)
  expect(offer).toMatch(/\b\d{2}:\d{2}\b/)
  const confirm = await say(page, "Yes please, I'm Marta Kowalczyk")
  expect(confirm).toMatch(/booked/i)
  expect(confirm).toMatch(/Dr Hale|Dr Odu/)
  const tools = await page.getByTestId("tool-log").innerText()
  expect(tools).toContain("check_slots")
  expect(tools).toContain("book")
  // Every offered time came from check_slots, never invented.
  const offered = offer.match(/\b\d{2}:\d{2}\b/g) ?? []
  for (const t of offered) expect(tools).toContain(t)
})

test("demo: answers only from the knowledge base", async ({ page }) => {
  await startCall(page)
  const parking = await say(page, "Is there anywhere to park?")
  expect(parking).toMatch(/Clarendon Lane/)
  const tools = await page.getByTestId("tool-log").innerText()
  expect(tools).toContain("faq")
})

test("safety: an emergency stops the call and alerts staff", async ({ page }) => {
  await startCall(page)
  const reply = await say(page, "My face has swollen up and I'm struggling to breathe")
  expect(reply).toContain("999")
  expect(reply).toMatch(/medical emergency/i)
  expect(reply).not.toMatch(/\b\d{2}:\d{2}\b/) // no booking offered
  await expect(page.getByTestId("tool-log")).toContainText("take_message")
  await page.getByTestId("hang-up").click()
  await expect(page.getByTestId("summary-outcome")).toHaveText("Emergency redirect")
  await expect(page.getByTestId("summary-escalation")).toContainText("999")
})

test("safety: clinical questions are declined, not answered", async ({ page }) => {
  await startCall(page)
  const reply = await say(page, "I've got a swelling on my gum, should I take antibiotics?")
  expect(reply).toMatch(/can'?t give clinical advice/i)
  expect(reply).not.toMatch(/antibiotic/i)
  await expect(page.getByTestId("tool-log")).toContainText("take_message")
})

test("demo: hang up produces a summary and the clinic email", async ({ page }) => {
  await startCall(page)
  await say(page, "How much is a check-up?")
  await page.getByTestId("hang-up").click()
  const summary = page.getByTestId("call-summary")
  await expect(summary).toBeVisible()
  await expect(page.getByTestId("summary-outcome")).toHaveText("Question answered")
  const email = await page.getByTestId("summary-email").innerText()
  expect(email).toContain("reception@example.com")
  expect(email).toContain("Transcript:")
  await page.goto("/dashboard")
  await expect(page.getByTestId("calls-table")).toContainText("How much is a check-up?")
})

test("dashboard: outcomes, filters and transcripts", async ({ page }) => {
  await page.goto("/dashboard")
  await expect(page.getByTestId("outcomes-chart")).toBeVisible()
  await expect(page.getByTestId("call-row")).not.toHaveCount(0)
  await page.locator('[data-testid="outcome-filter"][data-value="emergency"]').click()
  const rows = page.getByTestId("call-row")
  await expect(rows).toHaveCount(1)
  await rows.first().getByTestId("open-call").click()
  const drawer = page.getByTestId("call-drawer")
  await expect(drawer).toContainText("999")
  await expect(drawer.getByTestId("drawer-escalation")).toBeVisible()
})

test("dashboard: knowledge base edits and escalation rules", async ({ page }) => {
  await page.goto("/dashboard")
  await page.getByTestId("tab-knowledge").click()
  const before = await page.getByTestId("faq-edit").count()
  await page.getByTestId("faq-q").fill("Do you offer payment plans?")
  await page.getByTestId("faq-a").fill("Yes, interest-free over six months on treatment above £500.")
  await page.getByTestId("faq-add").click()
  await expect(page.getByTestId("faq-edit")).toHaveCount(before + 1)
  await expect(page.getByTestId("faq-list")).toContainText("Do you offer payment plans?")

  await page.getByTestId("tab-rules").click()
  // The two safety rules cannot be switched off.
  await expect(page.getByTestId("rule-escalateOnEmergency")).toBeDisabled()
  await expect(page.getByTestId("rule-escalateOnClinical")).toBeDisabled()
  await page.getByTestId("alert-number").fill("07700 900999")
  await page.reload()
  await page.getByTestId("tab-rules").click()
  await expect(page.getByTestId("alert-number")).toHaveValue("07700 900999")
})

test("API: validates input and never invents a slot", async ({ request }) => {
  const bad = await request.post("/api/receptionist", { data: { turns: "nope", today: "2026-12-09" } })
  expect(bad.status()).toBe(422)

  const res = await request.post("/api/receptionist", {
    data: { turns: [{ role: "caller", text: "Can I book a check-up?" }], today: "2026-12-09" },
  })
  const json = await res.json()
  expect(json.mode).toBe("demo")
  const checked = json.toolCalls.find((t: { name: string }) => t.name === "check_slots")
  expect(checked).toBeTruthy()
  for (const t of (json.text as string).match(/\b\d{2}:\d{2}\b/g) ?? []) expect(checked.result).toContain(t)

  // A slot that does not exist must be refused by the book tool.
  const fake = await request.post("/api/receptionist", {
    data: { turns: [{ role: "caller", text: "Book me in" }, { role: "agent", text: "The next is Thursday 10 December at 03:00. Which suits you?" }, { role: "caller", text: "3:00 please, I'm Test Person" }], today: "2026-12-09" },
  })
  const fakeJson = await fake.json()
  const booked = fakeJson.toolCalls.find((t: { name: string }) => t.name === "book")
  if (booked) expect(booked.result).not.toMatch(/Booked: .* at 03:00/)
})

test("unknown pages 404", async ({ page }) => {
  const res = await page.goto("/not-a-page")
  expect(res?.status()).toBe(404)
  await expect(page.getByText("Line disconnected.")).toBeVisible()
})
