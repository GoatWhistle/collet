import { describe, expect, it } from "vitest"
import { createResampler, createVoiceActivity, encodeWav, WAV_RATE } from "@/shared/audio"

function tone(seconds: number, amplitude: number): Float32Array {
  return Float32Array.from(
    { length: Math.round(WAV_RATE * seconds) },
    (_, index) => amplitude * Math.sin((2 * Math.PI * 220 * index) / WAV_RATE),
  )
}

describe("encodeWav", () => {
  it("writes a 16 kHz mono PCM16 header before the samples", async () => {
    const blob = encodeWav(new Float32Array(160))
    const view = new DataView(await blob.arrayBuffer())
    expect(blob.size).toBe(44 + 320)
    expect(view.getUint16(22, true)).toBe(1)
    expect(view.getUint32(24, true)).toBe(WAV_RATE)
  })
})

describe("createResampler", () => {
  it("converts 48 kHz input to the 16 kHz rate", () => {
    const resample = createResampler(48000)
    expect(resample(new Float32Array(4800)).length).toBe(1600)
  })
})

describe("createVoiceActivity", () => {
  it("hears a tone after silence and counts the quiet after it", () => {
    const activity = createVoiceActivity()
    activity.push(new Float32Array(WAV_RATE))
    expect(activity.heard).toBe(false)
    activity.push(tone(1, 0.5))
    activity.push(new Float32Array(WAV_RATE))
    expect(activity.heard).toBe(true)
    expect(activity.quietSeconds).toBeGreaterThan(0.8)
  })
})
