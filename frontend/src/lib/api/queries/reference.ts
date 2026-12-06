"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, type Schemas, send, unwrap } from "../client"
import { keys } from "./keys"

export function useCatalog() {
  return useQuery({
    queryKey: keys.catalog,
    queryFn: () => unwrap(api.GET("/api/v1/reference/catalog")),
  })
}

export function useAddMachine() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["MachineInput"]) =>
      unwrap(api.POST("/api/v1/reference/machines", { body })),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.catalog }),
  })
}

export function useSetMachineAvailable() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, available }: { readonly id: string; readonly available: boolean }) =>
      unwrap(
        api.PATCH("/api/v1/reference/machines/{machine_id}", {
          params: { path: { machine_id: id } },
          body: { available },
        }),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.catalog }),
  })
}

export function useSetMachineLoad() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, load }: { readonly id: string; readonly load: number }) =>
      unwrap(
        api.PATCH("/api/v1/reference/machines/{machine_id}", {
          params: { path: { machine_id: id } },
          body: { load_pct: load },
        }),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.catalog }),
  })
}

export function useDeleteMachine() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      send<null>(`/api/v1/reference/machines/${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.catalog }),
  })
}

export function useAddResource() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas["ResourceInput"]) =>
      unwrap(api.POST("/api/v1/reference/resources", { body })),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.catalog }),
  })
}

export function useDeleteResource() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      send<null>(`/api/v1/reference/resources/${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.catalog }),
  })
}

export function useReadings(machine: string | null) {
  return useQuery({
    queryKey: keys.readings(machine ?? ""),
    enabled: machine !== null,
    queryFn: () => unwrap(api.GET("/api/v1/forecast/readings", { params: { query: { machine } } })),
  })
}

export type Catalog = NonNullable<ReturnType<typeof useCatalog>["data"]>
export type CatalogMachine = Catalog["machines"][number]
export type CatalogResource = Catalog["resources"][number]
export type CatalogOperation = Catalog["operations"][number]
