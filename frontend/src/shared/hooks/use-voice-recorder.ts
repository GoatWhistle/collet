import { useCallback, useEffect, useRef, useState } from "react"
import { type Microphone, openMicrophone, VoiceError, type VoiceProblem } from "@/shared/audio"
import { motionMs } from "@/shared/motion"

export type VoiceState = "idle" | "starting" | "listening" | "transcribing"
export type VoiceEnd = "silence" | "finish" | "limit"

export interface VoiceRecorderOptions {
  readonly transcribe: (clip: Blob, signal: AbortSignal) => Promise<string>
  readonly onText: (text: string, end: VoiceEnd) => void
  readonly silenceSeconds?: number
}

export interface VoiceRecorder {
  readonly state: VoiceState
  readonly problem: VoiceProblem | null
  readonly elapsedMs: number
  level(): number
  start(): void
  finish(): void
  cancel(): void
  dismiss(): void
}

interface Take {
  readonly attempt: number
  readonly controller: AbortController
  microphone: Microphone | null
  ending: boolean
}

const DEFAULT_SILENCE_SECONDS = 3

function problemOf(error: unknown): VoiceProblem {
  return error instanceof VoiceError ? error.problem : "unavailable"
}

export function useVoiceRecorder(options: VoiceRecorderOptions): VoiceRecorder {
  const [state, setState] = useState<VoiceState>("idle")
  const [problem, setProblem] = useState<VoiceProblem | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  const take = useRef<Take | null>(null)
  const attempts = useRef(0)
  const latest = useRef(options)
  latest.current = options

  const release = useCallback((current: Take) => {
    current.microphone?.close()
    current.microphone = null
  }, [])

  const settle = useCallback((current: Take, failure: VoiceProblem | null) => {
    if (take.current !== current) return
    take.current = null
    setState("idle")
    setProblem(failure)
  }, [])

  const end = useCallback(
    async (current: Take, reason: VoiceEnd) => {
      if (current.ending || take.current !== current || current.microphone === null) return
      current.ending = true
      const clip = current.microphone.clip(reason !== "silence")
      release(current)
      if (clip === null) return settle(current, "silence")
      setState("transcribing")
      try {
        const text = (await latest.current.transcribe(clip, current.controller.signal)).trim()
        if (take.current !== current) return
        if (text === "") return settle(current, "silence")
        settle(current, null)
        latest.current.onText(text, reason)
      } catch (error) {
        if (!current.controller.signal.aborted) settle(current, problemOf(error))
      }
    },
    [release, settle],
  )

  const fail = useCallback(
    (current: Take, failure: VoiceProblem) => {
      current.controller.abort()
      release(current)
      settle(current, failure)
    },
    [release, settle],
  )

  const start = useCallback(() => {
    if (take.current !== null) return
    attempts.current += 1
    const current: Take = {
      attempt: attempts.current,
      controller: new AbortController(),
      microphone: null,
      ending: false,
    }
    take.current = current
    setProblem(null)
    setElapsedMs(0)
    setState("starting")
    openMicrophone({
      silenceSeconds: latest.current.silenceSeconds ?? DEFAULT_SILENCE_SECONDS,
      onSilence: () => void end(current, "silence"),
      onLost: () => fail(current, "lost"),
    }).then(
      (microphone) => {
        if (take.current !== current) return microphone.close()
        current.microphone = microphone
        setState("listening")
      },
      (error: unknown) => settle(current, problemOf(error)),
    )
  }, [end, fail, settle])

  const cancel = useCallback(() => {
    const current = take.current
    if (current === null) return
    current.controller.abort()
    release(current)
    settle(current, null)
  }, [release, settle])

  const finish = useCallback(() => {
    if (take.current !== null) void end(take.current, "finish")
  }, [end])

  useEffect(() => {
    if (state !== "listening") return
    const startedAt = performance.now()
    const limit = motionMs("--delay-voice-limit")
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - startedAt
      setElapsedMs(elapsed)
      if (elapsed >= limit && take.current !== null) void end(take.current, "limit")
    }, motionMs("--delay-clock"))
    return () => window.clearInterval(timer)
  }, [state, end])

  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === "hidden") cancel()
    }
    document.addEventListener("visibilitychange", hide)
    return () => {
      document.removeEventListener("visibilitychange", hide)
      cancel()
    }
  }, [cancel])

  return {
    state,
    problem,
    elapsedMs,
    level: () => take.current?.microphone?.level() ?? 0,
    start,
    finish,
    cancel,
    dismiss: () => setProblem(null),
  }
}
