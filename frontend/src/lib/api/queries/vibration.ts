"use client"

import { queryOptions, useMutation, useQueries, useQuery } from "@tanstack/react-query"
import { api, type Schemas, send, unwrap } from "../client"
import { keys } from "./keys"

export function useVibrationRecordings() {
  return useQuery({
    queryKey: keys.vibrationRecordings,
    queryFn: () => unwrap(api.GET("/api/v1/vibration/recordings")),
  })
}

function vibrationRecording(name: string) {
  return queryOptions({
    queryKey: keys.vibrationRecording(name),
    queryFn: () =>
      unwrap(api.GET("/api/v1/vibration/recordings/{name}", { params: { path: { name } } })),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useVibrationAnalyses(names: readonly string[]) {
  return useQueries({ queries: names.map(vibrationRecording) })
}

export function useAnalyzeVibration() {
  return useMutation({
    mutationFn: (file: File) => {
      const body = new FormData()
      body.append("file", file)
      return send<Schemas["VibrationAnalysisResponse"]>("/api/v1/vibration/analyze", {
        method: "POST",
        body,
      })
    },
  })
}
