import { connectCapture } from "./capture-node"
import { createVoiceActivity } from "./voice-activity"
import { captureProblem, VoiceError } from "./voice-error"
import { createResampler, encodeWav, levelDb, WAV_RATE } from "./wav"

const QUIET_DB = -60
const LOUD_DB = -18
const TAIL_SECONDS = 1.5

export interface MicrophoneOptions {
  readonly silenceSeconds: number
  readonly onSilence: () => void
  readonly onLost: () => void
}

export interface Microphone {
  readonly heard: boolean
  level(): number
  clip(whole: boolean): Blob | null
  close(): void
}

type ContextConstructor = new () => AudioContext

function contextConstructor(): ContextConstructor | undefined {
  const scope = globalThis as unknown as Record<string, ContextConstructor | undefined>
  return scope.AudioContext ?? scope.webkitAudioContext
}

export function microphoneSupported(): boolean {
  return Boolean(
    globalThis.isSecureContext &&
      typeof globalThis.navigator?.mediaDevices?.getUserMedia === "function" &&
      contextConstructor(),
  )
}

async function requestStream(context: AudioContext): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    })
  } catch (error) {
    context.close().catch(() => undefined)
    throw new VoiceError(captureProblem(error))
  }
}

function concat(chunks: readonly Float32Array[], end: number): Float32Array {
  const samples = new Float32Array(end)
  let offset = 0
  for (const chunk of chunks) {
    if (offset >= end) break
    const part = chunk.subarray(0, end - offset)
    samples.set(part, offset)
    offset += part.length
  }
  return samples
}

export async function openMicrophone(options: MicrophoneOptions): Promise<Microphone> {
  const Context = contextConstructor()
  if (Context === undefined) throw new VoiceError("failed")
  const context = new Context()
  context.resume().catch(() => undefined)
  const stream = await requestStream(context)
  const resample = createResampler(context.sampleRate)
  const activity = createVoiceActivity()
  const chunks: Float32Array[] = []
  let length = 0
  let loudness = 0
  let closed = false
  let silenced = false
  const accept = (raw: Float32Array) => {
    if (closed) return
    loudness = Math.min(1, Math.max(0, (levelDb(raw) - QUIET_DB) / (LOUD_DB - QUIET_DB)))
    const samples = resample(raw)
    chunks.push(samples)
    length += samples.length
    activity.push(samples)
    const quiet = activity.heard ? activity.quietSeconds : activity.elapsedSeconds
    if (!silenced && quiet >= options.silenceSeconds) {
      silenced = true
      options.onSilence()
    }
  }
  const stopTracks = () => {
    for (const track of stream.getTracks()) track.stop()
  }
  const source = context.createMediaStreamSource(stream)
  let node: AudioNode
  try {
    node = await connectCapture(context, source, accept)
    if (context.state === "suspended") await context.resume().catch(() => undefined)
  } catch {
    stopTracks()
    context.close().catch(() => undefined)
    throw new VoiceError("failed")
  }
  for (const track of stream.getAudioTracks())
    track.addEventListener("ended", () => {
      if (!closed) options.onLost()
    })
  return {
    get heard() {
      return activity.heard
    },
    level: () => (closed ? 0 : loudness),
    clip(whole) {
      if (!activity.heard) return null
      const voiced = activity.voicedUntil + Math.round(TAIL_SECONDS * WAV_RATE)
      return encodeWav(concat(chunks, whole ? length : Math.min(length, voiced)))
    },
    close() {
      if (closed) return
      closed = true
      stopTracks()
      source.disconnect()
      node.disconnect()
      context.close().catch(() => undefined)
    },
  }
}
