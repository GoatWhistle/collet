import assert from "node:assert/strict"

export function fakeSpeech() {
  window.__spoken = []
  const voices = new URL(location.href).searchParams.get("voices") === "en" ? [{ lang: "en-US", localService: true }] : [{ lang: "ru-RU", localService: true }]
  const engine = {
    queue: [],
    getVoices: () => voices,
    addEventListener() {},
    resume() {},
    cancel() {
      clearTimeout(this.timer)
      this.queue = []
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
      }, 400)
    }
  }
  Object.defineProperty(window, "speechSynthesis", { value: engine })
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text
    }
  }
}

export async function inspectReplies(page, { expect, at }) {
  await page.goto(at("/?thread=review#page"))
  const replies = page.locator("#messages .entry.assistant")
  await expect(page.locator("#messages [role=note][aria-label='Сомнения']")).toHaveCount(2)
  await expect(page.locator("#messages [role=meter]")).toHaveAttribute("aria-valuenow", "25")
  await expect(page.locator("#messages .bars")).toBeVisible()
  const doubtful = replies.filter({ has: page.locator("[role=note]") }).first()
  await doubtful.locator(".cite").nth(1).click()
  await expect(page.locator("#source-title")).toHaveText("conditions.md")
  await expect(page.locator("#source-content mark.cited")).toContainText("первым шёл A")
  await expect(page.locator("#source-content mark.cited")).toBeInViewport()
  await replies.first().locator(".source-ref").click()
  await expect(page.locator("#source-title")).toHaveText("runs.csv")
  await expect(page.locator("#source-content tr.cited")).toHaveCount(3)
  await page.locator("#copy-thread").click()
  const copied = await page.evaluate(async () => (await navigator.clipboard.readText()).replaceAll("\r\n", "\n"))
  for (const part of ["Разбор измерений", "Вопрос: Какой вариант взять", "Сомнения (уверенность низкая)", "[1] runs.csv, строки 1–3", "Ответ: Вариант B"]) {
    assert.ok(copied.includes(part), `Copied conversation lacks "${part}"`)
  }
}

export async function inspectSpeech(browser, options, { expect, at }) {
  const context = await browser.newContext(options)
  await context.addInitScript(fakeSpeech)
  const page = await context.newPage()
  await page.goto(at("/?thread=review#page"))
  const reply = page.locator("#messages .entry.assistant").filter({ has: page.locator("[role=note]") }).first()
  await reply.hover()
  const speak = reply.locator(".speak")
  await speak.click()
  await expect(speak).toHaveAttribute("aria-pressed", "true")
  await expect(reply.locator("[data-reading]")).toHaveCount(1)
  const spoken = await page.evaluate(() => window.__spoken)
  assert.ok(spoken.length >= 4 && spoken.every((text) => !/\[\d\]/.test(text)), "Speech should read sentences without citation markers")
  assert.ok(spoken.includes("Сомнения"), "Speech should read the doubts")
  await page.mouse.move(0, 0)
  await expect(reply.locator(".metadata")).toHaveCSS("opacity", "1")
  await speak.click()
  await expect(speak).toHaveAttribute("aria-pressed", "false")
  await expect(reply.locator("[data-reading]")).toHaveCount(0)
  await page.goto(at("/?thread=review&voices=en#page"))
  const plain = page.locator("#messages .entry.assistant").first()
  await plain.hover()
  await plain.locator(".speak").click()
  await expect(plain.locator(".speech-note")).toHaveText("В системе нет русского голоса")
  await page.goto(at("/?start=new&speech=sample#page"))
  await page.locator("#voice").click()
  await expect(page.locator("#composer")).toHaveAttribute("data-voice", "listening")
  await page.waitForTimeout(800)
  await page.locator("#voice-done").click()
  await expect(page.locator("#draft")).toHaveValue("Покажи результаты каждого запуска")
  await page.locator("#draft").press("Enter")
  await expect(page.locator("#messages .entry.assistant .speak")).toHaveAttribute("aria-pressed", "true")
  await page.locator("#new").click()
  await expect.poll(() => page.evaluate(() => window.speechSynthesis.queue.length)).toBe(0)
  await page.locator("#draft").fill("Сравни варианты")
  await page.locator("#draft").press("Enter")
  await expect(page.locator("#messages .entry.assistant .speak")).toHaveAttribute("aria-pressed", "false")
  await context.close()
}
