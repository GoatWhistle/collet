import type { ToolShape } from "@/components/three"
import type { Catalog, CatalogResource } from "@/lib/api"

export const FAMILIES = ["cutting", "holders", "fixtures", "instruments"] as const

export type Family = (typeof FAMILIES)[number]

export const PREFIX: Record<Family, string> = {
  cutting: "T",
  holders: "AH",
  fixtures: "FX",
  instruments: "INS-",
}

const SHAPES: Record<Family, readonly ToolShape[]> = {
  cutting: ["faceMill", "endMill", "drill", "reamer", "scraper"],
  holders: ["arbor", "collet"],
  fixtures: ["vise", "clamps", "rests", "tray"],
  instruments: ["caliper", "micrometer", "cmm", "boreGauge", "profilometer", "lens"],
}

const FALLBACK: Record<Family, ToolShape> = {
  cutting: "endMill",
  holders: "collet",
  fixtures: "clamps",
  instruments: "caliper",
}

function isFamily(value: string | null | undefined): value is Family {
  return FAMILIES.some((family) => family === value)
}

export function familyOf(resource: CatalogResource): Family {
  return isFamily(resource.family) ? resource.family : "cutting"
}

export function shapeOf(resource: CatalogResource, family: Family): ToolShape {
  const own = SHAPES[family].find((shape) => shape === resource.shape)
  return own ?? FALLBACK[family]
}

export function groupTools(catalog: Catalog): Record<Family, CatalogResource[]> {
  const groups: Record<Family, CatalogResource[]> = {
    cutting: [],
    holders: [],
    fixtures: [],
    instruments: [],
  }
  for (const resource of catalog.resources) groups[familyOf(resource)].push(resource)
  return groups
}

export function nextCode(family: Family, resources: readonly CatalogResource[]): string {
  const prefix = PREFIX[family]
  const taken = new Set(resources.map((resource) => resource.resource_id.toUpperCase()))
  for (let index = 1; index < 1000; index += 1) {
    const code = `${prefix}${String(index).padStart(2, "0")}`
    if (!taken.has(code.toUpperCase())) return code
  }
  return prefix
}

export function categoryFor(family: Family, resources: readonly CatalogResource[]): string | null {
  return resources.find((resource) => familyOf(resource) === family)?.category ?? null
}
