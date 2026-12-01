import assert from "node:assert/strict"
import { createRequire } from "node:module"

const require = createRequire(new URL("../../frontend/package.json", import.meta.url))
const { chromium, webkit, devices, expect } = require("@playwright/test")
const { default: AxeBuilder } = require("@axe-core/playwright")
const base = new URL("http://127.0.0.1:4186")
if (process.argv[2]) {
  const port = Number(process.argv[2])
  assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, "Expected a local preview port")
  base.port = String(port)
}
const at = (path) => new URL(path, base).href
const fakeMedia = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"]

async function scan(page, label) {
  await page.waitForTimeout(400)
  const { violations } = await new AxeBuilder({ page }).analyze()
  const summary = violations.map((item) => `${item.id}: ${item.nodes.map((node) => node.target).join(" ")}`)
  assert.deepEqual(summary, [], `Accessibility violations in ${label}`)
}

async function inspectDesignSystem(page) {
  const applied = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement)
    return {
      font: getComputedStyle(document.body).fontFamily,
      tokenFont: root.getPropertyValue("--font-sans").trim(),
      incoming: root.getPropertyValue("--chat-incoming").trim(),
      bubble: getComputedStyle(document.querySelector(".assistant .bubble")).backgroundColor,
      mark: document.querySelectorAll(".product-mark svg").length
    }
  })
  assert.ok(applied.tokenFont && applied.font.includes(applied.tokenFont.split(",")[0].trim()), "Body ignores --font-sans")
  assert.ok(applied.incoming && applied.bubble !== "rgba(0, 0, 0, 0)", "Incoming bubble ignores --chat-incoming")
  assert.ok(applied.mark >= 2, "Product mark was not inlined from the frontend favicon")
}

async function inspectTheme(page) {
  const root = page.locator("html")
  const before = await root.getAttribute("data-theme")
  await page.locator("#theme").click()
  const after = before === "dark" ? "light" : "dark"
  await expect(root).toHaveAttribute("data-theme", after)
  await page.reload()
  await expect(root).toHaveAttribute("data-theme", after)
  await scan(page, `${after} theme`)
  await page.locator("#theme").click()
  await expect(root).toHaveAttribute("data-theme", before)
}

async function inspectPlacements(page, touch) {
  const scroll = page.locator("#scroll")
  const composer = page.locator("#composer")
  for (const placement of ["page", "side", "widget"]) {
    await page.locator(`a[href="#${placement}"]`).click()
    if (touch && placement === "widget") await page.locator("#launcher").tap()
    await expect(composer).toBeInViewport()
    await expect(page.locator("#title")).toHaveJSProperty("scrollHeight", await page.locator("#title").evaluate((node) => node.clientHeight))
    if (!touch && placement === "side") {
      const splitter = page.locator("#splitter")
      await splitter.press("Home")
      const min = await splitter.getAttribute("aria-valuemin")
      await expect(splitter).toHaveAttribute("aria-valuenow", min)
    }
    if (!touch) await scan(page, `${placement} placement`)
    const before = await composer.boundingBox()
    const code = page.locator("#messages pre")
    await code.scrollIntoViewIfNeeded()
    const geometry = await scroll.evaluate((node) => ({
      position: node.scrollTop,
      overflow: node.scrollWidth - node.clientWidth,
      pageOverflow: document.documentElement.scrollWidth - window.innerWidth
    }))
    assert.ok(geometry.position > 0, "Long replies should scroll within the transcript")
    assert.ok(geometry.overflow <= 1 && geometry.pageOverflow <= 1, "Transcript overflow")
    const after = await composer.boundingBox()
    assert.ok(Math.abs(before.y - after.y) <= 1, "Reading earlier turns moved the composer")
    const reply = page.locator("#messages .entry").filter({ has: page.locator("pre") })
    if (touch) await reply.locator(".bubble p").tap()
    else await reply.hover()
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
  await page.goto(at("/?start=new#page"))
  await expect(page.locator("#messages .start")).toBeVisible()
  await expect(draft).toHaveValue("")
  const before = await page.locator("#composer").boundingBox()
  await draft.fill("Compare the two runs")
  await draft.press("Enter")
  await expect(entries).toHaveCount(2)
  const after = await page.locator("#composer").boundingBox()
  assert.ok(Math.abs(before.y - after.y) <= 1, "First send moved the composer")
  await page.goto(at("/?thread=review#page"))
  await expect(draft).toHaveValue(draftText)
  await expect(entries).toHaveCount(count)
  await expect(failure).toHaveCount(0)
}

async function record(page) {
  await page.locator("#voice").click()
  await expect(page.locator("#composer")).toHaveAttribute("data-voice", "listening")
  await expect(page.locator("#voice-done")).toBeFocused()
}

async function inspectVoice(page, axe) {
  const composer = page.locator("#composer")
  const draft = page.locator("#draft")
  await page.goto(at("/?start=new&speech=sample#page"))
  const bottom = (await composer.boundingBox()).y + (await composer.boundingBox()).height
  await draft.fill("Сравни")
  await record(page)
  await expect(page.locator("#voice-wave i").first()).toBeVisible()
  const listening = await composer.boundingBox()
  assert.ok(Math.abs(listening.y + listening.height - bottom) <= 1, "Recording moved the composer's bottom edge")
  if (axe) await scan(page, "voice recording")
  await page.waitForTimeout(1200)
  await expect(page.locator("#voice-clock")).toHaveText(/^0:0[1-9]$/)
  await page.locator("#voice-done").click()
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await expect(draft).toHaveValue("Сравни покажи результаты каждого запуска")
  await expect(draft).toBeFocused()
  await expect(page.locator("#send")).toBeEnabled()
  await record(page)
  await page.keyboard.press("Escape")
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await expect(draft).toHaveValue("Сравни покажи результаты каждого запуска")
  await expect(page.locator("#voice")).toBeFocused()
  await record(page)
  await page.locator(`a[href="#widget"]`).click()
  await expect(page.locator(`a[href="#widget"]`)).toHaveAttribute("aria-current", "page")
  if (await page.locator("#close").isVisible()) await page.locator("#close").click()
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await page.locator("#launcher").click()
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.resolve(new AudioContext().createMediaStreamDestination().stream)
  })
  await record(page)
  await page.locator("#voice-done").click()
  await expect(page.locator("#voice-error")).toContainText("Речь не распознана")
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("blocked", "NotAllowedError"))
  })
  await page.locator("#voice").click()
  await expect(page.locator("#voice-error")).toContainText("Нет доступа к микрофону")
  await expect(composer).toHaveAttribute("data-voice", "idle")
  if (axe) await scan(page, "voice error")
  await draft.press("End")
  await draft.pressSequentially("!")
  await expect(page.locator("#voice-error")).toBeHidden()
}

async function runProfile(name, engine, options, launch = {}) {
  const browser = await engine.launch(launch)
  try {
    const context = await browser.newContext(options)
    const page = await context.newPage()
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.goto(at("/?thread=review#page"))
    const transcript = page.locator("#messages")
    await expect(transcript.locator("blockquote")).toBeVisible()
    for (const selector of ["table", ".chart", "ul", "ol", "pre"]) {
      await expect(transcript.locator(selector).first()).toBeVisible()
    }
    await inspectDesignSystem(page)
    const touch = Boolean(options.hasTouch)
    if (!touch) await inspectTheme(page)
    await inspectPlacements(page, touch)
    await inspectThread(page)
    const voice = launch.args?.includes(fakeMedia[1])
    if (voice) await inspectVoice(page, !touch)
    assert.deepEqual(errors, [])
    console.log(`${name}: design system, placements, rich replies, drafts, retry${voice ? ", voice" : ""} passed`)
  } finally {
    await browser.close()
  }
}

await runProfile("Desktop Chromium", chromium, {
  viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write", "microphone"]
}, { args: fakeMedia })
await runProfile("Android emulation", chromium, { ...devices["Pixel 5"], permissions: ["microphone"] }, { args: fakeMedia })
await runProfile("iOS emulation", webkit, { ...devices["iPhone X"], reducedMotion: "reduce" })
