import { levelDb, WAV_RATE } from "./wav"

const FRAME_SECONDS = 0.03
const BACKGROUND_SECONDS = 10
const MARGIN_DB = 12
const FLOOR_DB = -55
const CEILING_DB = -20
const SILENT_DB = -100
const VOICED_SECONDS = 0.15
const PEAK_DROP_DB = 30

export interface VoiceActivity {
  readonly heard: boolean
  readonly quietSeconds: number
  readonly elapsedSeconds: number
  readonly voicedUntil: number
  push(samples: Float32Array): void
}

export function createVoiceActivity(): VoiceActivity {
  const frameSize = Math.round(WAV_RATE * FRAME_SECONDS)
  const windowFrames = Math.round(BACKGROUND_SECONDS / FRAME_SECONDS)
  const neededFrames = Math.round(VOICED_SECONDS / FRAME_SECONDS)
  const levels: number[] = []
  let pending = new Float32Array(0)
  let frames = 0
  let run = 0
  let lastVoiced = -1
  let peak = SILENT_DB

  const frame = (level: number) => {
    levels.push(level)
    if (levels.length > windowFrames) levels.shift()
    const sorted = [...levels].sort((left, right) => left - right)
    const background = (sorted[Math.floor(0.1 * sorted.length)] ?? SILENT_DB) + MARGIN_DB
    const bounded = Math.min(Math.max(background, FLOOR_DB), CEILING_DB)
    const threshold = Math.max(bounded, peak - PEAK_DROP_DB)
    run = level > threshold ? run + 1 : 0
    if (run >= neededFrames) {
      lastVoiced = frames
      peak = Math.max(peak, level)
    }
    frames += 1
  }

  return {
    get heard() {
      return lastVoiced >= 0
    },
    get quietSeconds() {
      return (frames - lastVoiced - 1) * FRAME_SECONDS
    },
    get elapsedSeconds() {
      return frames * FRAME_SECONDS
    },
    get voicedUntil() {
      return (lastVoiced + 1) * frameSize
    },
    push(samples) {
      const data = new Float32Array(pending.length + samples.length)
      data.set(pending)
      data.set(samples, pending.length)
      let offset = 0
      for (; offset + frameSize <= data.length; offset += frameSize)
        frame(levelDb(data.subarray(offset, offset + frameSize)))
      pending = data.slice(offset)
    },
  }
}
