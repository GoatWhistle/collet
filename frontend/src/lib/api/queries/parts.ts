"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { Schemas } from "../client"
import { api, send, unwrap } from "../client"
import { keys } from "./keys"

export function useParts() {
  return useQuery({
    queryKey: keys.parts,
    queryFn: () => unwrap(api.GET("/api/v1/parts")),
  })
}

export function usePart(id: string) {
  return useQuery({
    queryKey: keys.part(id),
    queryFn: () =>
      unwrap(api.GET("/api/v1/parts/{part_id}", { params: { path: { part_id: id } } })),
  })
}

export function usePartGeometry(id: string | null) {
  return useQuery({
    queryKey: keys.partGeometry(id ?? ""),
    enabled: id !== null,
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: () =>
      unwrap(
        api.GET("/api/v1/parts/{part_id}/geometry", { params: { path: { part_id: id ?? "" } } }),
      ),
  })
}

export function usePartTask(id: string) {
  return useQuery({
    queryKey: keys.partTask(id),
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: () =>
      unwrap(api.GET("/api/v1/parts/{part_id}/task", { params: { path: { part_id: id } } })),
  })
}

export interface PartUpload {
  readonly step: File
  readonly requirements: File
  readonly task: File | null
  readonly designation: string | null
}

export function useUploadPart() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ step, requirements, task, designation }: PartUpload) => {
      const body = new FormData()
      body.append("step", step)
      body.append("requirements", requirements)
      if (task !== null) body.append("task", task)
      if (designation !== null && designation !== "") body.append("designation", designation)
      return send<Schemas["PartSummarySchema"]>("/api/v1/parts", { method: "POST", body })
    },
    onSuccess: () => client.invalidateQueries({ queryKey: keys.parts }),
  })
}

export function useDeletePart() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      send<null>(`/api/v1/parts/${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.parts }),
  })
}
