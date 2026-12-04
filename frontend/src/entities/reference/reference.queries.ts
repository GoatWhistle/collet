import { useQuery } from "@tanstack/react-query"
import { api, type components, unwrap } from "@/shared/api"

export type Catalog = components["schemas"]["CatalogResponse"]
export type Machine = components["schemas"]["MachineSchema"]
export type ColumnLinks = components["schemas"]["LinksResponse"]

export const referenceKeys = {
  catalog: ["reference", "catalog"] as const,
  links: ["reference", "links"] as const,
}

export function useCatalog() {
  return useQuery({
    queryKey: referenceKeys.catalog,
    queryFn: ({ signal }) => unwrap(api.GET("/api/v1/reference/catalog", { signal })),
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useColumnLinks() {
  return useQuery({
    queryKey: referenceKeys.links,
    queryFn: ({ signal }) => unwrap(api.GET("/api/v1/reference/links", { signal })),
    staleTime: Number.POSITIVE_INFINITY,
  })
}
