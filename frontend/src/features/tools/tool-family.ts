import type { ToolShape } from "@/components/three"
import type { Catalog, CatalogResource } from "@/lib/api"
import { dictionaries } from "@/lib/i18n/resources"

export const FAMILIES = ["cutting", "holders", "fixtures", "instruments"] as const

export type Family = (typeof FAMILIES)[number]

export const PREFIX: Record<Family, string> = {
  cutting: "T",
  holders: "AH",
  fixtures: "FX",
  instruments: "INS-",
}

const PATTERN: Record<Family, RegExp> = {
  cutting: /^T\d/i,
  holders: /^AH\d/i,
  fixtures: /^FX\d/i,
  instruments: /^INS-?\d/i,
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

function prefixFamily(id: string): Family | null {
  return FAMILIES.find((family) => PATTERN[family].test(id)) ?? null
}

export function familyOf(resource: CatalogResource, resources: readonly CatalogResource[]): Family {
  const own = prefixFamily(resource.resource_id)
  if (own !== null) return own
  const twin = resources.find(
    (other) => other.category === resource.category && prefixFamily(other.resource_id) !== null,
  )
  return twin === undefined ? "cutting" : (prefixFamily(twin.resource_id) ?? "cutting")
}

function stems(shape: ToolShape): string[] {
  return [dictionaries.ru.tools.match[shape], dictionaries.en.tools.match[shape]]
    .flatMap((value) => value.toLowerCase().split(/\s+/))
    .filter((stem) => stem.length > 1)
}

export function shapeOf(resource: CatalogResource, family: Family): ToolShape {
  const text = resource.description.toLowerCase()
  const found = SHAPES[family].find((shape) => stems(shape).some((stem) => text.includes(stem)))
  if (found !== undefined) return found
  const { diameter_mm: diameter, work_length_mm: length } = resource
  if (family === "cutting" && diameter !== null && length !== null && diameter >= length * 2)
    return "faceMill"
  return FALLBACK[family]
}

export function groupTools(catalog: Catalog): Record<Family, CatalogResource[]> {
  const groups: Record<Family, CatalogResource[]> = {
    cutting: [],
    holders: [],
    fixtures: [],
    instruments: [],
  }
  for (const resource of catalog.resources)
    groups[familyOf(resource, catalog.resources)].push(resource)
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
  return (
    resources.find((resource) => prefixFamily(resource.resource_id) === family)?.category ?? null
  )
}
