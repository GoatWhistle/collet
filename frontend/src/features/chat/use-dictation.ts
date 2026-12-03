import { useEffect } from "react"
import { useDictationAvailable, useTranscribe } from "@/entities/speech"
import { useVoiceRecorder, type VoiceEnd, type VoiceRecorder } from "@/shared/hooks"

export interface Dictation {
  readonly available: boolean
  readonly recorder: VoiceRecorder
  readonly active: boolean
}

export function useDictation(
  language: string,
  onText: (text: string, end: VoiceEnd) => void,
): Dictation {
  const available = useDictationAvailable()
  const transcribe = useTranscribe(language)
  const recorder = useVoiceRecorder({ transcribe, onText })
  const active = recorder.state !== "idle"
  const { cancel } = recorder

  useEffect(() => {
    if (!active) return
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel()
    }
    document.addEventListener("keydown", onEscape)
    return () => document.removeEventListener("keydown", onEscape)
  }, [active, cancel])

  return { available, recorder, active }
}
