import { useQuery } from "@tanstack/react-query"
import { useCallback } from "react"
import { api, isApiError, unwrap } from "@/shared/api"
import { microphoneSupported, VoiceError, type VoiceProblem } from "@/shared/audio"

export const SPEECH_STATUS_PATH = "/api/v1/speech"
export const TRANSCRIPTION_PATH = "/api/v1/audio/transcriptions"

export const speechKeys = {
  status: ["speech", "status"] as const,
}

const PROBLEM_BY_CODE: Readonly<Record<string, VoiceProblem>> = {
  speech_not_detected: "silence",
  invalid_audio: "failed",
  audio_too_large: "failed",
  speech_unavailable: "unavailable",
}

export function useSpeechStatus() {
  return useQuery({
    queryKey: speechKeys.status,
    queryFn: ({ signal }) => unwrap(api.GET(SPEECH_STATUS_PATH, { signal })),
    enabled: microphoneSupported(),
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useDictationAvailable(): boolean {
  const status = useSpeechStatus()
  return microphoneSupported() && status.data?.available === true
}

function transcriptionForm(clip: Blob, language: string): FormData {
  const form = new FormData()
  form.append("file", clip, "speech.wav")
  form.append("language", language)
  return form
}

export function useTranscribe(
  language: string,
): (clip: Blob, signal: AbortSignal) => Promise<string> {
  return useCallback(
    async (clip, signal) => {
      try {
        const result = await unwrap(
          api.POST(TRANSCRIPTION_PATH, {
            body: { file: "", language },
            bodySerializer: () => transcriptionForm(clip, language),
            signal,
          }),
        )
        return result.text
      } catch (error) {
        if (isApiError(error)) throw new VoiceError(PROBLEM_BY_CODE[error.code] ?? "unavailable")
        throw error
      }
    },
    [language],
  )
}
