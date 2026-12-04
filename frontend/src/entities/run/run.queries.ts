import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, unwrap } from "@/shared/api"
import type { Availability, RunMode, UploadFiles } from "./run.types"

export const runKeys = {
  all: ["runs"] as const,
  list: ["runs", "list"] as const,
  demo: ["runs", "demo"] as const,
  detail: (id: string) => ["runs", "detail", id] as const,
  geometry: (id: string) => ["runs", "geometry", id] as const,
  documents: (id: string) => ["runs", "documents", id] as const,
  briefing: (id: string) => ["runs", "briefing", id] as const,
  compare: (base: string, other: string) => ["runs", "compare", base, other] as const,
}

export function useRuns() {
  return useQuery({
    queryKey: runKeys.list,
    queryFn: ({ signal }) => unwrap(api.GET("/api/v1/runs", { signal })),
  })
}

export function useDemoParts() {
  return useQuery({
    queryKey: runKeys.demo,
    queryFn: ({ signal }) => unwrap(api.GET("/api/v1/runs/demo", { signal })),
  })
}

export function useRun(runId: string) {
  return useQuery({
    queryKey: runKeys.detail(runId),
    queryFn: ({ signal }) =>
      unwrap(api.GET("/api/v1/runs/{run_id}", { params: { path: { run_id: runId } }, signal })),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useRunGeometry(runId: string) {
  return useQuery({
    queryKey: runKeys.geometry(runId),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/runs/{run_id}/geometry", {
          params: { path: { run_id: runId } },
          signal,
        }),
      ),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useRunDocuments(runId: string) {
  return useQuery({
    queryKey: runKeys.documents(runId),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/runs/{run_id}/documents", {
          params: { path: { run_id: runId } },
          signal,
        }),
      ),
  })
}

export function useRunBriefing(runId: string) {
  return useQuery({
    queryKey: runKeys.briefing(runId),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/runs/{run_id}/briefing", {
          params: { path: { run_id: runId } },
          signal,
        }),
      ),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useCreateBriefing(runId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () =>
      unwrap(api.POST("/api/v1/runs/{run_id}/briefing", { params: { path: { run_id: runId } } })),
    onSuccess: (data) => client.setQueryData(runKeys.briefing(runId), data),
  })
}

export function useRunComparison(base: string, other: string) {
  return useQuery({
    queryKey: runKeys.compare(base, other),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET("/api/v1/runs/{run_id}/compare/{other_id}", {
          params: { path: { run_id: base, other_id: other } },
          signal,
        }),
      ),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

function useRunCreated() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: runKeys.list })
}

export function useStartDemoRun() {
  const onSuccess = useRunCreated()
  return useMutation({
    mutationFn: (input: {
      readonly part: string
      readonly availability: Availability
      readonly mode: RunMode
    }) =>
      unwrap(
        api.POST("/api/v1/runs/demo/{part}", {
          params: { path: { part: input.part } },
          body: { availability: input.availability, mode: input.mode },
        }),
      ),
    onSuccess,
  })
}

export function useRerun() {
  const onSuccess = useRunCreated()
  return useMutation({
    mutationFn: (input: { readonly runId: string; readonly availability: Availability }) =>
      unwrap(
        api.POST("/api/v1/runs/{run_id}/rerun", {
          params: { path: { run_id: input.runId } },
          body: { availability: input.availability },
        }),
      ),
    onSuccess,
  })
}

function formOf(files: UploadFiles): FormData {
  const form = new FormData()
  form.append("step", files.step)
  form.append("requirements", files.requirements)
  form.append("task", files.task)
  if (files.readings !== null) form.append("readings", files.readings)
  if (files.availability !== null) form.append("availability", files.availability)
  form.append("mode", files.mode)
  return form
}

export function useUploadRun() {
  const onSuccess = useRunCreated()
  return useMutation({
    mutationFn: (files: UploadFiles) =>
      unwrap(
        api.POST("/api/v1/runs", {
          body: { step: "", requirements: "", task: "", mode: files.mode },
          bodySerializer: () => formOf(files),
        }),
      ),
    onSuccess,
  })
}

export function useParseAvailability() {
  return useMutation({
    mutationFn: (file: File) =>
      unwrap(
        api.POST("/api/v1/runs/availability", {
          body: { availability: "" },
          bodySerializer: () => {
            const form = new FormData()
            form.append("availability", file)
            return form
          },
        }),
      ),
  })
}
