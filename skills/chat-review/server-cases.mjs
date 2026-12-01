import assert from "node:assert/strict"

const heard = "Покажи результаты каждого запуска"

function silentWav(seconds = 0.25, rate = 16000) {
  const samples = Math.round(seconds * rate)
  const buffer = Buffer.alloc(44 + samples * 2)
  buffer.write("RIFF", 0)
  buffer.writeUInt32LE(36 + samples * 2, 4)
  buffer.write("WAVEfmt ", 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(rate, 24)
  buffer.writeUInt32LE(rate * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write("data", 36)
  buffer.writeUInt32LE(samples * 2, 40)
  return buffer
}

function spokenQuestion() {
  navigator.mediaDevices.getUserMedia = async () => {
    const context = new AudioContext()
    const tone = context.createOscillator()
    const gain = context.createGain()
    const target = context.createMediaStreamDestination()
    tone.frequency.value = 220
    gain.gain.setValueAtTime(0, context.currentTime)
    gain.gain.setValueAtTime(0.4, context.currentTime + 0.6)
    gain.gain.setValueAtTime(0, context.currentTime + 1.6)
    tone.connect(gain).connect(target)
    tone.start()
    return target.stream
  }
}

async function serve(context, broken = {}) {
  const calls = { spoken: [], clips: [] }
  await context.route("**/api/v1/speech", (route) => route.fulfill({ json: { available: true, languages: ["ru", "uz", "kk", "ky"], voices: ["ru"] } }))
  await context.route("**/api/v1/speech/transcriptions**", async (route) => {
    calls.clips.push(route.request().postDataBuffer())
    if (broken.recognition) return route.fulfill({ status: 503, json: { code: "speech_unavailable" } })
    if (broken.audio) return route.fulfill({ status: 422, json: { code: "invalid_audio" } })
    if (broken.slow) await new Promise((resolve) => setTimeout(resolve, 1500))
    return route.fulfill({ json: { text: heard, duration_ms: 1000 } }).catch(() => {})
  })
  await context.route("**/api/v1/speech/synthesis", (route) => {
    calls.spoken.push(route.request().postDataJSON().text)
    if (broken.synthesis) return route.fulfill({ status: 503, json: { code: "synthesis_unavailable" } })
    return route.fulfill({ status: 200, contentType: "audio/wav", body: silentWav() })
  })
  return calls
}

export async function inspectServerVoice(browser, options, { expect, at }) {
  const context = await browser.newContext(options)
  const calls = await serve(context)
  await context.addInitScript(spokenQuestion)
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto(at("/?start=new#page"))
  await page.locator("#voice").click()
  await expect(page.locator("#composer")).toHaveAttribute("data-voice", "listening")
  await expect(page.locator("#composer")).toHaveAttribute("data-voice", "idle", { timeout: 15000 })
  await expect(page.locator("#messages .entry.user .bubble")).toHaveText(heard)
  const clip = calls.clips[0]
  assert.ok(clip && clip.subarray(0, 4).toString() === "RIFF" && clip.readUInt32LE(24) === 16000, "Dictation should upload a 16 kHz WAV")
  const answer = page.locator("#messages .entry.assistant .speak")
  await expect(answer).toHaveAttribute("aria-pressed", "true")
  await expect(answer).toHaveAttribute("aria-pressed", "false", { timeout: 15000 })
  assert.ok(calls.spoken.length >= 1 && calls.spoken.every((text) => !/\[\d\]/.test(text)), "Each spoken piece goes to the server voice")
  await page.goto(at("/?thread=review#page"))
  const reply = page.locator("#messages .entry.assistant").filter({ has: page.locator("[role=note]") }).first()
  await reply.hover()
  await reply.locator(".speak").click()
  await expect(reply.locator("[data-reading]")).toHaveCount(1)
  await expect.poll(() => calls.spoken.includes("Сомнения")).toBe(true)
  await reply.locator(".speak").click()
  await expect(reply.locator("[data-reading]")).toHaveCount(0)
  const requested = calls.spoken.length
  await page.waitForTimeout(800)
  assert.equal(calls.spoken.length, requested, "Stopping should not request more speech")
  await page.goto(at("/?start=new#page"))
  await page.locator("#voice").click()
  await expect(page.locator("#voice-done")).toHaveAttribute("aria-disabled", "false")
  await page.waitForTimeout(900)
  await page.locator("#voice-done").click()
  await expect(page.locator("#draft")).toHaveValue(heard)
  await expect(page.locator("#messages .entry")).toHaveCount(0)
  assert.deepEqual(errors, [])
  await context.close()
  const slow = await browser.newContext(options)
  await serve(slow, { slow: true })
  await slow.addInitScript(spokenQuestion)
  const waiting = await slow.newPage()
  await waiting.goto(at("/?start=new#page"))
  await waiting.locator("#voice").click()
  await expect(waiting.locator("#composer")).toHaveAttribute("data-voice", "transcribing", { timeout: 15000 })
  await waiting.keyboard.press("Escape")
  await expect(waiting.locator("#composer")).toHaveAttribute("data-voice", "idle")
  await waiting.waitForTimeout(2000)
  await expect(waiting.locator("#messages .entry")).toHaveCount(0)
  await expect(waiting.locator("#draft")).toHaveValue("")
  await slow.close()
  const garbled = await browser.newContext(options)
  await serve(garbled, { audio: true })
  await garbled.addInitScript(spokenQuestion)
  const invalid = await garbled.newPage()
  await invalid.goto(at("/?start=new#page"))
  await invalid.locator("#voice").click()
  await expect(invalid.locator("#voice-error")).toContainText("Не удалось записать голос", { timeout: 15000 })
  await garbled.close()
  const failing = await browser.newContext(options)
  await serve(failing, { synthesis: true, recognition: true })
  await failing.addInitScript(spokenQuestion)
  const broken = await failing.newPage()
  await broken.goto(at("/?thread=review#page"))
  const first = broken.locator("#messages .entry.assistant").first()
  await first.hover()
  await first.locator(".speak").click()
  await expect(broken.locator("#voice-error")).toContainText("Озвучка прервалась")
  await broken.locator("#voice").click()
  await expect(broken.locator("#voice-error")).toContainText("Распознавание речи недоступно", { timeout: 15000 })
  await failing.close()
}
