import assert from "node:assert/strict"
import { createRequire } from "node:module"

const require = createRequire(new URL("../../frontend/package.json", import.meta.url))
const { chromium, webkit, devices, expect } = require("@playwright/test")
const base = new URL("http://127.0.0.1:4186")
if (process.argv[2]) {
  const port = Number(process.argv[2])
  assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, "Expected a local preview port")
  base.port = String(port)
}

async function inspectPlacements(page, touch) {
  const scroll = page.locator("#scroll")
  const composer = page.locator("#composer")
  for (const placement of ["page", "side", "widget"]) {
    await page.locator(`a[href="#${placement}"]`).click()
    if (touch && placement === "widget") await page.locator("#launcher").tap()
    await expect(composer).toBeInViewport()
    if (!touch && placement === "side") {
      const splitter = page.locator("#splitter")
      await splitter.press("Home")
      const min = await splitter.getAttribute("aria-valuemin")
      await expect(splitter).toHaveAttribute("aria-valuenow", min)
    }
    const before = await composer.boundingBox()
    const code = page.locator("#messages pre")
    await code.scrollIntoViewIfNeeded()
    const geometry = await scroll.evaluate(node => ({
      position: node.scrollTop,
      overflow: node.scrollWidth - node.clientWidth,
      pageOverflow: document.documentElement.scrollWidth - window.innerWidth
    }))
    assert.ok(geometry.position > 0, "Long replies should scroll within the transcript")
    assert.ok(geometry.overflow <= 1 && geometry.pageOverflow <= 1, "Transcript overflow")
    const after = await composer.boundingBox()
    assert.ok(Math.abs(before.y - after.y) <= 1, "Reading earlier turns moved the composer")
    const reply = page.locator("#messages .entry").filter({ has: page.locator("pre") })
    if (touch) {
      await reply.locator(".bubble p").tap()
    } else {
      await reply.hover()
    }
    await expect(reply.locator(".metadata")).toHaveCSS("opacity", "1")
    if (!touch) {
      await reply.locator(".copy").click()
      const expected = await code.textContent()
      await expect.poll(() => page.evaluate(async () =>
        (await navigator.clipboard.readText()).replaceAll("\r\n", "\n")
      )).toContain(expected)
    }
  }
}

async function inspectThread(page) {
  const entries = page.locator("#messages article")
  const count = await entries.count()
  const failure = entries.filter({ has: page.locator(".failure") })
  await expect(failure).toHaveCount(1)
  const draft = page.locator("#draft")
  const draftText = "Continue comparing the last two runs"
  await draft.fill(draftText)
  await failure.getByRole("button").click()
  await expect(failure).toHaveCount(0)
  await expect(entries).toHaveCount(count)
  await expect(entries.last()).toHaveClass(/assistant/)
  await page.locator("#close").click()
  await page.locator("#launcher").click()
  await expect(draft).toHaveValue(draftText)
  await page.goto(new URL("/?start=new#page", base).href)
  await expect(page.locator("#messages .start")).toBeVisible()
  await expect(draft).toHaveValue("")
  const before = await page.locator("#composer").boundingBox()
  await draft.fill("Compare the two runs")
  await draft.press("Enter")
  await expect(entries).toHaveCount(2)
  const after = await page.locator("#composer").boundingBox()
  assert.ok(Math.abs(before.y - after.y) <= 1, "First send moved the composer")
  await page.goto(new URL("/?thread=review#page", base).href)
  await expect(draft).toHaveValue(draftText)
  await expect(entries).toHaveCount(count)
  await expect(failure).toHaveCount(0)
}

async function runProfile(name, engine, options) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage(options)
    const errors = []
    page.on("pageerror", error => errors.push(error.message))
    await page.goto(new URL("/?thread=review#page", base).href)
    const transcript = page.locator("#messages")
    await expect(transcript.locator("blockquote")).toBeVisible()
    for (const selector of ["table", ".chart", "ul", "ol", "pre"]) {
      await expect(transcript.locator(selector).first()).toBeVisible()
    }
    await inspectPlacements(page, Boolean(options.hasTouch))
    await inspectThread(page)
    assert.deepEqual(errors, [])
    console.log(`${name}: placements, rich replies, draft recovery, first send and retry passed`)
  } finally {
    await browser.close()
  }
}

await runProfile("Desktop Chromium", chromium, {
  viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"]
})
await runProfile("Android emulation", chromium, devices["Pixel 5"])
await runProfile("iOS emulation", webkit, {
  ...devices["iPhone X"], reducedMotion: "reduce"
})
