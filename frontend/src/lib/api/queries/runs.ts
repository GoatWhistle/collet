"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, send, unwrap } from "../client"
import { keys } from "./keys"

export function useRuns(limit = 30) {
  return useQuery({
    queryKey: [...keys.runs, limit],
    queryFn: () => unwrap(api.GET("/api/v1/runs", { params: { query: { limit } } })),
  })
}

export function useRun(id: string) {
  return useQuery({
    queryKey: keys.run(id),
    queryFn: () => unwrap(api.GET("/api/v1/runs/{run_id}", { params: { path: { run_id: id } } })),
  })
}

export function useRunComparison(base: string | null, other: string) {
  return useQuery({
    queryKey: keys.runComparison(base ?? "", other),
    enabled: base !== null,
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/runs/{run_id}/compare/{other_id}", {
          params: { path: { run_id: base ?? "", other_id: other } },
        }),
      ),
  })
}

export function useRunGeometry(id: string) {
  return useQuery({
    queryKey: keys.runGeometry(id),
    queryFn: () =>
      unwrap(api.GET("/api/v1/runs/{run_id}/geometry", { params: { path: { run_id: id } } })),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useRunDocuments(id: string) {
  return useQuery({
    queryKey: keys.runDocuments(id),
    queryFn: () =>
      unwrap(api.GET("/api/v1/runs/{run_id}/documents", { params: { path: { run_id: id } } })),
  })
}

export function documentUrl(runId: string, kind: string): string {
  return `/api/v1/runs/${encodeURIComponent(runId)}/documents/${encodeURIComponent(kind)}`
}

export interface PartRunInput {
  readonly partId: string
  readonly task: File | null
  readonly machineIds: readonly string[]
  readonly load: Readonly<Record<string, number>>
  readonly mode: "auto" | "interactive"
}

export function useStartPartRun() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ partId, task, machineIds, load, mode }: PartRunInput) => {
      const body = new FormData()
      if (task !== null) body.append("task", task)
      for (const id of machineIds) body.append("machine_ids", id)
      body.append("mode", mode)
      if (Object.keys(load).length > 0) body.append("load", JSON.stringify(load))
      return send<{ run_id: string }>(`/api/v1/parts/${encodeURIComponent(partId)}/runs`, {
        method: "POST",
        body,
      })
    },
    onSuccess: () => client.invalidateQueries({ queryKey: keys.runs }),
  })
}

export interface RerunChanges {
  readonly availability: Record<string, boolean>
  readonly load: Record<string, number>
}

export function useRerun(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ availability, load }: RerunChanges) =>
      unwrap(
        api.POST("/api/v1/runs/{run_id}/rerun", {
          params: { path: { run_id: id } },
          body: { availability, load },
        }),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.runs }),
  })
}

export type RunReport = NonNullable<ReturnType<typeof useRun>["data"]>
