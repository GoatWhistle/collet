"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import { api, type Schemas, send, unwrap } from "../client"
import { keys } from "./keys"

export function useVibrationRecordings() {
  return useQuery({
    queryKey: keys.vibrationRecordings,
    queryFn: () => unwrap(api.GET("/api/v1/vibration/recordings")),
  })
}

export function useVibrationRecording(name: string | null) {
  return useQuery({
    queryKey: keys.vibrationRecording(name ?? ""),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/vibration/recordings/{name}", { params: { path: { name: name ?? "" } } }),
      ),
    enabled: name !== null,
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useAnalyzeVibration() {
  return useMutation({
    mutationFn: (file: File) => {
      const body = new FormData()
      body.append("file", file)
      return send<Schemas["AnalysisResponse"]>("/api/v1/vibration/analyze", {
        method: "POST",
        body,
      })
    },
  })
}
