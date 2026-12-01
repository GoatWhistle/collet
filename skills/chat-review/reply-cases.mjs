import assert from "node:assert/strict"
import { withoutSpeechService } from "./voice-cases.mjs"

export function fakeSpeech() {
  window.__spoken = []
  window.__cancels = 0
  const step = Number(new URL(location.href).searchParams.get("step") ?? 400)
  const voices = new URL(location.href).searchParams.get("voices") === "en" ? [{ lang: "en-US", localService: true }] : [{ lang: "ru-RU", localService: true }]
  const engine = {
    queue: [],
    getVoices: () => voices,
    addEventListener() {},
    resume() {},
    cancel() {
      window.__cancels += 1
      clearTimeout(this.timer)
      const dropped = this.queue
      this.queue = []
      for (const utterance of dropped) utterance.onerror?.({ error: "interrupted" })
    },
    speak(utterance) {
      window.__spoken.push(utterance.text)
      this.queue.push(utterance)
      if (this.queue.length === 1) this.next()
    },
    next() {
      const utterance = this.queue[0]
      if (!utterance) return
      utterance.onstart?.()
      this.timer = setTimeout(() => {
        this.queue.shift()
        utterance.onend?.()
        this.next()
      }, step)
    }
  }
  window.__interrupt = () => {
    clearTimeout(engine.timer)
    const current = engine.queue.shift()
    current?.onerror?.({ error: "interrupted" })
  }
  Object.defineProperty(window, "speechSynthesis", { value: engine })
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text
    }
  }
}

const clipboard = (page) => page.evaluate(async () => (await navigator.clipboard.readText()).replaceAll("\r\n", "\n").replaceAll("\u00a0", " "))

function includesAll(text, parts, what) {
  for (const part of parts) assert.ok(text.includes(part), `${what} lacks "${part}"`)
}

export async function inspectReplies(page, { expect, at }) {
  await page.goto(at("/?thread=review#page"))
  const replies = page.locator("#messages .entry.assistant")
  await expect.poll(() => page.locator("#messages [role=note][aria-label='Сомнения']").count()).toBeGreaterThanOrEqual(2)
  await expect(page.locator("#messages [role=meter]")).toHaveAttribute("aria-valuenow", "25")
  await expect(page.locator("#messages .means")).toBeVisible()
  const doubtful = replies.filter({ has: page.locator("[role=note]") }).first()
  await doubtful.locator(".cite").nth(1).click()
  await expect(page.locator("#source-title")).toHaveText("conditions.md")
  await expect(page.locator("#source-content mark.cited")).toContainText("первым шёл A")
  await expect(page.locator("#source-content mark.cited")).toBeInViewport()
  await replies.first().locator(".source-ref").click()
  await expect(page.locator("#source-title")).toHaveText("runs.csv")
  await expect(page.locator("#source-content tr.cited")).toHaveCount(3)
  await doubtful.hover()
  await doubtful.locator(".copy").click()
  includesAll(await clipboard(page), ["Сомнения (уверенность в выводе низкая)", "[2] conditions.md, абзац 2: «В каждой паре первым шёл A, вторым B.»"], "Copied reply")
  await page.locator("#copy-thread").click()
  includesAll(await clipboard(page), ["Разбор измерений", "Вопрос: Какой вариант взять", "Выигрыш B относительно A: 25 %, сильно", "[1] runs.csv, строки 1–3", "Ответ: Вариант B"], "Copied conversation")
}

export async function inspectCitationOnPhone(page, { expect, at }) {
  await page.goto(at("/?thread=review#page"))
  const cite = page.locator("#messages .cite").first()
  await cite.tap()
  await expect(page.locator("#source-back")).toBeVisible()
  await expect(page.locator("#launcher")).toBeHidden()
  await expect(page.locator("#source-content tr.cited")).toHaveCount(3)
  await expect(page.locator("#source-content .cite-tag")).toHaveCount(1)
  await expect(page.locator("#source-content tr.cited").first()).toBeInViewport()
  await page.goBack()
  await expect(cite).toBeFocused()
  await expect(cite).toHaveAttribute("aria-current", "true")
  await expect(page).toHaveURL(/127\.0\.0\.1/)
  await page.locator("#messages .cite").nth(1).tap()
  await page.locator("#source-back").tap()
  await expect(page.locator("#messages .cite").nth(1)).toBeFocused()
}

export async function inspectStoredState(browser, options, { expect, at }) {
  const context = await browser.newContext(options)
  await withoutSpeechService(context)
  await context.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return
    sessionStorage.setItem("seeded", "1")
    localStorage.setItem("template.chat.v2", JSON.stringify({ active: "mine", threads: [
      { id: "mine", title: "Мой разговор", group: "Сегодня", entries: [
        { role: "user", text: "Вопрос", time: "10:00" },
        { role: "assistant", text: "Ответ", attachment: "__proto__", blocks: [{ kind: "scale", label: "x", value: 1, zones: [null] }, { kind: "stats", items: [{ label: "Ноль", value: "0" }] }] },
        null
      ] }
    ] }))
  })
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto(at("/#page"))
  await expect(page.locator("#title")).toHaveText("Мой разговор")
  await expect(page.locator("#messages .entry")).toHaveCount(2)
  await expect(page.locator("#messages .stats dd")).toHaveText("0")
  await expect(page.locator("#messages [role=meter]")).toHaveCount(0)
  await expect(page.locator(".thread").filter({ hasText: "Разбор измерений" })).toHaveCount(1)
  assert.deepEqual(errors, [])
  await context.close()
}

export async function inspectSpeech(browser, options, { expect, at }) {
  const context = await browser.newContext(options)
  await withoutSpeechService(context)
  await context.addInitScript(fakeSpeech)
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto(at("/?thread=review&step=1500#page"))
  const replies = page.locator("#messages .entry.assistant")
  const reply = replies.filter({ has: page.locator("[role=note]") }).first()
  await reply.hover()
  const speak = reply.locator(".speak")
  await speak.click()
  await expect(speak).toHaveAttribute("aria-pressed", "true")
  await expect(speak).toHaveAccessibleName("Озвучить ответ")
  await expect(reply.locator("[data-reading]")).toHaveCount(1)
  await expect(page.locator("#playback")).toBeVisible()
  const spoken = await page.evaluate(() => window.__spoken)
  assert.ok(spoken.length >= 4 && spoken.every((text) => !/\[\d\]/.test(text) && text.length <= 160), "Speech reads short pieces without citation markers")
  assert.ok(spoken.includes("Сомнения") && spoken.includes("Уверенность в выводе: низкая"), "Speech should read the doubts and the confidence")
  assert.ok(spoken.some((text) => text.includes("длительность, а")), "Removed citations leave no space before punctuation")
  await page.mouse.move(0, 0)
  await expect(reply.locator(".metadata")).toHaveCSS("opacity", "1")
  const other = replies.first()
  await other.hover()
  await other.locator(".speak").click()
  await expect(speak).toHaveAttribute("aria-pressed", "false")
  await expect(reply.locator("[data-reading]")).toHaveCount(0)
  await expect(other.locator(".speak")).toHaveAttribute("aria-pressed", "true")
  await page.evaluate(() => window.__interrupt())
  await expect(other.locator(".speak")).toHaveAttribute("aria-pressed", "false")
  await expect(other.locator("[data-reading]")).toHaveCount(0)
  await expect(page.locator("#playback")).toBeHidden()
  const means = replies.nth(3)
  await means.hover()
  await means.locator(".speak").click()
  await page.keyboard.press("Escape")
  await expect(means.locator(".speak")).toHaveAttribute("aria-pressed", "false")
  const read = (await page.evaluate(() => window.__spoken)).join(" ")
  for (const part of ["12 секунд у а и 9 секунд у бэ", "Среднее у а 12 секунд"]) assert.ok(read.includes(part), `Speech lacks "${part}"`)
  await page.goto(at("/?thread=review&step=50#page"))
  const short = page.locator("#messages .entry.assistant").first()
  await short.hover()
  await short.locator(".speak").click()
  await expect(short.locator(".speak")).toHaveAttribute("aria-pressed", "false")
  await page.goto(at("/?thread=review&voices=en#page"))
  const plain = page.locator("#messages .entry.assistant").first()
  await plain.hover()
  await plain.locator(".speak").click()
  await expect(page.locator("#voice-error")).toContainText("В системе нет русского голоса")
  await expect(page.locator("#playback")).toBeHidden()
  await page.goto(at("/?start=new&speech=sample&step=1500#page"))
  await page.locator("#voice").click()
  await expect(page.locator("#voice-done")).toHaveAttribute("aria-disabled", "false")
  await page.waitForTimeout(1200)
  await page.locator("#voice-done").click()
  await expect(page.locator("#draft")).toHaveValue("Покажи результаты каждого запуска")
  await page.locator("#draft").press("Enter")
  await expect(page.locator("#messages .entry.assistant .speak")).toHaveAttribute("aria-pressed", "true")
  await page.locator("#draft").fill("Сравни варианты")
  await page.locator("#draft").press("Enter")
  await expect(page.locator("#messages .entry.assistant .speak").first()).toHaveAttribute("aria-pressed", "false")
  await expect(page.locator("#playback")).toBeHidden()
  await page.locator("#voice").click()
  await expect(page.locator("#voice-done")).toHaveAttribute("aria-disabled", "false")
  await page.waitForTimeout(1200)
  await page.locator("#voice-done").click()
  await expect(page.locator("#draft")).toHaveValue("Покажи результаты каждого запуска")
  await page.locator("#draft").press("Enter")
  await expect(page.locator("#messages .entry.assistant .speak").last()).toHaveAttribute("aria-pressed", "true")
  const cancels = await page.evaluate(() => window.__cancels)
  await page.locator("#new").click()
  assert.ok((await page.evaluate(() => window.__cancels)) > cancels, "A new conversation should stop playback")
  await page.locator("#draft").fill("Сравни варианты")
  await page.locator("#draft").press("Enter")
  await expect(page.locator("#messages .entry.assistant .speak")).toHaveAttribute("aria-pressed", "false")
  assert.deepEqual(errors, [])
  await context.close()
}
