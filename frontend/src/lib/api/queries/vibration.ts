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

export interface VibrationRequest {
  readonly name: string
  readonly norm: string | null
}

function vibrationRecording({ name, norm }: VibrationRequest) {
  return queryOptions({
    queryKey: keys.vibrationRecording(name, norm),
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/vibration/recordings/{name}", {
          params: { path: { name }, query: norm === null ? {} : { norm } },
        }),
      ),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useVibrationAnalyses(requests: readonly VibrationRequest[]) {
  return useQueries({ queries: requests.map(vibrationRecording) })
}

export function useAnalyzeVibration() {
  return useMutation({
    mutationFn: ({ file, norm }: { readonly file: File; readonly norm: string | null }) => {
      const body = new FormData()
      body.append("file", file)
      const query = norm === null ? "" : `?norm=${encodeURIComponent(norm)}`
      return send<Schemas["VibrationAnalysisResponse"]>(`/api/v1/vibration/analyze${query}`, {
        method: "POST",
        body,
      })
    },
  })
}
