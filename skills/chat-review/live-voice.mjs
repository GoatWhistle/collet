import assert from "node:assert/strict"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"

const require = createRequire(new URL("../../frontend/package.json", import.meta.url))
const { chromium, expect } = require("@playwright/test")
const base = new URL(`http://127.0.0.1:${process.argv[2] ?? 4186}`)
const question = process.argv[3] ?? "Покажи результаты каждого запуска"
const at = (path) => new URL(path, base).href

const status = await (await fetch(at("/api/v1/speech"))).json()
assert.ok(status.available && status.voices.includes("ru"), "Start the speech service and the preview with --speech-url: recognition and a Russian voice are required")

const spoken = await fetch(at("/api/v1/speech/synthesis"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: question, language: "ru" }) })
assert.equal(spoken.status, 200, "Synthesis of the question failed")
const voice = Buffer.from(await spoken.arrayBuffer())
const rate = voice.readUInt32LE(24)
const pad = (seconds) => Buffer.alloc(Math.round(seconds * rate) * 2)
const data = Buffer.concat([pad(0.8), voice.subarray(44), pad(5)])
const header = Buffer.from(voice.subarray(0, 44))
header.writeUInt32LE(36 + data.length, 4)
header.writeUInt32LE(data.length, 40)
const folder = mkdtempSync(join(tmpdir(), "chat-voice-"))
const file = join(folder, "question.wav")
writeFileSync(file, Buffer.concat([header, data]))

function watchPlayback() {
  window.__played = []
  const play = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () {
    const record = { duration: 0, ended: false }
    window.__played.push(record)
    this.addEventListener("loadedmetadata", () => { record.duration = this.duration }, { once: true })
    this.addEventListener("ended", () => { record.ended = true }, { once: true })
    return play.call(this)
  }
  window.__read = []
  new MutationObserver((changes) => {
    for (const change of changes) if (change.target.hasAttribute?.("data-reading")) window.__read.push(change.target.textContent.trim().slice(0, 40))
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-reading"] })
}

const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${file}`] })
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["microphone"] })
  await context.addInitScript(watchPlayback)
  const page = await context.newPage()
  await page.goto(at("/?start=new#page"))
  await expect(page.locator("#voice")).toBeVisible()
  await page.locator("#voice").click()
  await expect(page.locator("#composer")).toHaveAttribute("data-voice", "listening")
  await expect(page.locator("#composer")).toHaveAttribute("data-voice", "idle", { timeout: 40000 })
  const recognized = (await page.locator("#messages .entry.user .bubble").textContent()).trim()
  console.log(`Recognized: «${recognized}»`)
  assert.match(recognized.toLowerCase(), /результат/, "Recognition should return the spoken question")
  const answer = page.locator("#messages .entry.assistant .speak")
  await expect(answer).toHaveAttribute("aria-pressed", "true")
  await expect(answer).toHaveAttribute("aria-pressed", "false", { timeout: 60000 })
  const played = await page.evaluate(() => window.__played.filter((item) => item.duration > 0.2))
  const seconds = played.reduce((sum, item) => sum + item.duration, 0)
  console.log(`Answer read aloud: ${played.length} piece(s), ${seconds.toFixed(1)} s of Piper audio, all ended: ${played.every((item) => item.ended)}`)
  assert.ok(played.length >= 1 && played.every((item) => item.ended), "The answer should play to the end")
  await page.goto(at("/?thread=review#page"))
  const reply = page.locator("#messages .entry.assistant").filter({ has: page.locator("[role=note]") }).first()
  await reply.hover()
  await reply.locator(".speak").click()
  await expect(reply.locator(".speak")).toHaveAttribute("aria-pressed", "false", { timeout: 120000 })
  const read = await page.evaluate(() => window.__read)
  console.log(`Doubts reply: highlighted ${read.length} unit(s): ${read.join(" | ")}`)
  assert.ok(read.length >= 4, "Highlight should move through the reply")
  console.log("Live voice: recognition, automatic send, server voice and highlighting passed")
} finally {
  await browser.close()
  rmSync(folder, { recursive: true, force: true })
}
