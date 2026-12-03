import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import chat from "../src/shared/i18n/locales/en/chat.json" with { type: "json" }
import errors from "../src/shared/i18n/locales/en/errors.json" with { type: "json" }

test.use({ locale: "en-US" })

test("stream rich answers from the backend and recover a failed reply", async ({ page }) => {
  await page.goto("/chat")
  const field = page.getByRole("textbox", { name: chat.composer.label })
  await field.fill("Show the quadratic formula")
  await field.press("Enter")
  const replies = page.getByRole("article", { name: chat.message.assistant })
  await expect(replies.last()).toHaveAttribute("aria-busy", "false")
  await expect(replies.last().locator(".katex-display").first()).toBeVisible()

  await field.fill("draw a chart 5000 at 7% over 12 steps")
  await field.press("Enter")
  await expect(replies.last().getByRole("figure").first()).toBeVisible()
  await expect(replies.last().locator("svg polyline").first()).toBeVisible()

  await field.fill("draw an svg diagram")
  await field.press("Enter")
  await expect(replies.last().locator('img[src^="data:image/svg+xml"]')).toBeVisible()

  await page.route("**/api/v1/chat/stream", (route) => route.abort("failed"), { times: 1 })
  await field.fill("one more")
  await field.press("Enter")
  const alert = replies.last().getByRole("alert")
  await expect(alert).toContainText(errors.api.network_unavailable)
  await alert.getByRole("button", { name: chat.message.retry }).click()
  await expect(replies.last()).toHaveAttribute("aria-busy", "false")
  await expect(replies.last().getByRole("alert")).toHaveCount(0)
  await page.reload()
  await expect(replies).toHaveCount(4)
})

for (const theme of ["light", "dark"] as const)
  test(`rich replies pass axe in the ${theme} theme`, async ({ page, context }) => {
    await context.addInitScript((chosen) => localStorage.setItem("app-theme", chosen), theme)
    await page.goto("/chat")
    const field = page.getByRole("textbox", { name: chat.composer.label })
    for (const question of ["formula", "chart", "svg", "code"]) {
      await field.fill(question)
      await field.press("Enter")
      await expect(
        page.getByRole("article", { name: chat.message.assistant }).last(),
      ).toHaveAttribute("aria-busy", "false")
    }
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze()
    expect(result.violations.map((violation) => violation.id)).toEqual([])
  })
