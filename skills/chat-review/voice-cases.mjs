import assert from "node:assert/strict"

export const fakeMedia = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"]

export function withoutSpeechService(context) {
  return context.route("**/api/v1/speech", (route) => route.fulfill({ json: { available: false, languages: [], voices: [] } }))
}

function fakeRecognition() {
  class FakeRecognition {
    start() {
      window.__recognitions = (window.__recognitions ?? 0) + 1
      this.session = window.__recognitions
      this.results = []
      this.timer = setTimeout(() => {
        this.results.push(Object.assign([{ transcript: this.session === 1 ? "первая часть" : "вторая часть" }], { isFinal: true }))
        this.onresult?.({ results: this.results })
        if (this.session === 1) setTimeout(() => this.onend?.(), 50)
      }, 150)
    }
    stop() {
      clearTimeout(this.timer)
      setTimeout(() => this.onend?.(), 30)
    }
    abort() {
      clearTimeout(this.timer)
      setTimeout(() => this.onend?.(), 0)
    }
  }
  window.SpeechRecognition = FakeRecognition
}

async function record(page, expect) {
  await page.locator("#voice").click()
  await expect(page.locator("#composer")).toHaveAttribute("data-voice", "listening")
  await expect(page.locator("#voice-done")).toBeFocused()
}

export async function inspectVoice(page, { expect, at, scan }) {
  const composer = page.locator("#composer")
  const draft = page.locator("#draft")
  await page.goto(at("/?start=new&speech=sample#page"))
  const box = await composer.boundingBox()
  await draft.fill("Сравни")
  await record(page, expect)
  await expect(page.locator("#voice-wave i").first()).toBeVisible()
  const listening = await composer.boundingBox()
  assert.ok(Math.abs(listening.y + listening.height - box.y - box.height) <= 1, "Recording moved the composer's bottom edge")
  await draft.click({ force: true })
  await expect(composer).toHaveCSS("border-top-color", await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"))
    probe.style.color = "var(--chat-live)"
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }))
  if (scan) await scan(page, "voice recording")
  await page.waitForTimeout(1200)
  await expect(page.locator("#voice-clock")).toHaveText(/^0:0[1-9]$/)
  await page.locator("#voice-done").click()
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await expect(draft).toHaveValue("Сравни Покажи результаты каждого запуска")
  await expect(draft).toBeFocused()
  await expect(page.locator("#send")).toBeEnabled()
  await record(page, expect)
  await page.locator("#messages .start h2").click()
  await page.keyboard.press("Escape")
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await expect(draft).toHaveValue("Сравни Покажи результаты каждого запуска")
  await expect(page.locator("#voice")).toBeFocused()
  await record(page, expect)
  await page.locator(`a[href="#widget"]`).click()
  await expect(page.locator(`a[href="#widget"]`)).toHaveAttribute("aria-current", "page")
  if (await page.locator("#close").isVisible()) await page.locator("#close").click()
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await page.locator("#launcher").click()
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.resolve(new AudioContext().createMediaStreamDestination().stream)
  })
  await record(page, expect)
  await page.locator("#voice-done").click()
  await expect(page.locator("#voice-error")).toContainText("Речь не распознана")
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("blocked", "NotAllowedError"))
  })
  await page.locator("#voice").click()
  await expect(page.locator("#voice-error")).toContainText("Нет доступа к микрофону")
  await expect(composer).toHaveAttribute("data-voice", "idle")
  if (scan) await scan(page, "voice error")
  await draft.press("End")
  await draft.pressSequentially("!")
  await expect(page.locator("#voice-error")).toBeHidden()
}

export async function inspectVoiceEdges(browser, options, { expect, at }) {
  const context = await browser.newContext(options)
  await withoutSpeechService(context)
  await context.addInitScript(fakeRecognition)
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  const composer = page.locator("#composer")
  const draft = page.locator("#draft")
  await page.goto(at("/?start=new#page"))
  await record(page, expect)
  await expect(draft).toHaveValue("первая часть")
  await expect.poll(() => page.evaluate(() => window.__recognitions)).toBe(2)
  await expect(composer).toHaveAttribute("data-voice", "listening")
  await expect(draft).toHaveValue("первая часть вторая часть")
  await page.locator("#voice-done").click()
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await expect(draft).toHaveValue("первая часть вторая часть")
  await page.evaluate(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = (constraints) => new Promise((resolve) => setTimeout(() => resolve(open(constraints)), 600))
  })
  await page.locator("#voice").click()
  await expect(composer).toHaveAttribute("data-voice", "starting")
  await page.keyboard.press("Escape")
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await page.waitForTimeout(900)
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await page.evaluate(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      window.__stream = await open(constraints)
      return window.__stream
    }
  })
  await record(page, expect)
  await page.locator(".thread").filter({ hasText: "Разбор измерений" }).click()
  await expect(composer).toHaveAttribute("data-voice", "idle")
  await record(page, expect)
  await page.evaluate(() => window.__stream.getAudioTracks()[0].dispatchEvent(new Event("ended")))
  await expect(page.locator("#voice-error")).toContainText("Микрофон отключился")
  await expect(composer).toHaveAttribute("data-voice", "idle")
  assert.deepEqual(errors, [])
  await context.close()
  const timed = await browser.newContext(options)
  await withoutSpeechService(timed)
  const clocked = await timed.newPage()
  await clocked.clock.install()
  await clocked.goto(at("/?start=new&speech=sample#page"))
  await record(clocked, expect)
  await clocked.clock.runFor(59000)
  await expect(clocked.locator("#composer")).toHaveAttribute("data-voice", "listening")
  await clocked.clock.runFor(1300)
  await expect(clocked.locator("#composer")).toHaveAttribute("data-voice", "transcribing")
  await expect(clocked.locator("#notice")).toHaveText("Запись остановлена: прошла минута")
  await clocked.clock.runFor(1000)
  await expect(clocked.locator("#composer")).toHaveAttribute("data-voice", "idle")
  await expect(clocked.locator("#draft")).toHaveValue("Покажи результаты каждого запуска")
  await timed.close()
}
