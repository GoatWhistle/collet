import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { fakeMedia, inspectVoice, inspectVoiceEdges, withoutSpeechService } from "./voice-cases.mjs"
import { inspectServerVoice } from "./server-cases.mjs"
import { inspectCitationOnPhone, inspectReplies, inspectSpeech, inspectStoredState } from "./reply-cases.mjs"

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

async function scan(page, label) {
  await page.waitForTimeout(400)
  const { violations } = await new AxeBuilder({ page }).analyze()
  const summary = violations.map((item) => `${item.id}: ${item.nodes.map((node) => node.target).join(" ")}`)
  assert.deepEqual(summary, [], `Accessibility violations in ${label}`)
}

async function inspectDesignSystem(page) {
  await expect.poll(() => page.evaluate(() =>
    [...document.querySelectorAll("img.product-mark")].filter((mark) => mark.complete && mark.naturalWidth > 0).length
  ), { message: "Product mark did not load from the frontend favicon" }).toBe(2)
  const applied = await page.evaluate(async () => {
    await document.fonts.ready
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-sans").split(",")[0].trim().replace(/["']/g, "")
    const probe = document.body.appendChild(document.createElement("i"))
    probe.style.backgroundColor = "var(--chat-incoming)"
    const incoming = getComputedStyle(probe).backgroundColor
    probe.remove()
    return {
      family,
      body: getComputedStyle(document.body).fontFamily,
      loaded: [...document.fonts].some((face) => face.family.replace(/["']/g, "") === family && face.status === "loaded"),
      incoming,
      bubble: getComputedStyle(document.querySelector(".assistant .bubble")).backgroundColor
    }
  })
  assert.ok(applied.body.includes(applied.family), `Body font ignores --font-sans (${applied.family})`)
  assert.ok(applied.loaded, `${applied.family} did not load; install the frontend's dependencies`)
  assert.equal(applied.bubble, applied.incoming, "Incoming bubble ignores --chat-incoming")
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

async function inspectWidgetHeight(page) {
  const handle = page.getByRole("separator", { name: "Высота виджета" })
  await handle.hover()
  const grip = await handle.boundingBox()
  const widget = page.locator("#journal")
  const before = await widget.boundingBox()
  const x = grip.x + grip.width / 2
  const y = grip.y + grip.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 12, y + 80, { steps: 4 })
  await page.mouse.up()
  const after = await widget.boundingBox()
  assert.equal(after.height, before.height - 80)
  assert.equal(after.y + after.height, before.y + before.height)
  assert.equal(after.width, before.width)
  await handle.press("ArrowUp")
  await expect(handle).toHaveAttribute("aria-valuenow", String(after.height + 20))
  await handle.press("Home")
  await expect(handle).toHaveAttribute("aria-valuenow", await handle.getAttribute("aria-valuemin"))
  await handle.press("End")
  await expect(handle).toHaveAttribute("aria-valuenow", await handle.getAttribute("aria-valuemax"))
  const expanded = await widget.boundingBox()
  const workspace = await page.locator("#workspace").boundingBox()
  assert.ok(expanded.y > workspace.y)
  assert.equal(expanded.y + expanded.height, before.y + before.height)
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
    if (!touch && placement === "widget") await inspectWidgetHeight(page)
    else await expect(page.locator("#widget-top")).toBeHidden()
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

async function runProfile(name, engine, options, launch = {}) {
  const browser = await engine.launch(launch)
  try {
    const context = await browser.newContext(options)
    await withoutSpeechService(context)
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
    if (voice) await inspectVoice(page, { expect, at, scan: touch ? null : scan })
    if (voice && !touch) await inspectVoiceEdges(browser, options, { expect, at })
    if (!touch) await inspectReplies(page, { expect, at })
    else await inspectCitationOnPhone(page, { expect, at })
    if (!touch) await inspectStoredState(browser, options, { expect, at })
    if (voice && !touch) await inspectSpeech(browser, options, { expect, at })
    if (voice && !touch) await inspectServerVoice(browser, options, { expect, at })
    assert.deepEqual(errors, [])
    console.log(`${name}: design system, placements, rich replies, drafts, retry${voice ? ", voice" : ""}${touch ? ", citations" : ", sources, copy, stored state, speech, server voice"} passed`)
  } finally {
    await browser.close()
  }
}

await runProfile("Desktop Chromium", chromium, {
  viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write", "microphone"]
}, { args: fakeMedia })
await runProfile("Android emulation", chromium, { ...devices["Pixel 5"], permissions: ["microphone"] }, { args: fakeMedia })
await runProfile("iOS emulation", webkit, { ...devices["iPhone X"], reducedMotion: "reduce" })
