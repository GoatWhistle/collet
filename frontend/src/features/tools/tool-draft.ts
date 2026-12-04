import type { Catalog, Schemas } from "@/lib/api"
import { categoryFor, type Family, nextCode } from "./tool-family"

export interface ToolDraft {
  readonly family: Family
  readonly code: string
  readonly text: string
  readonly diameter: string
  readonly length: string
  readonly machines: readonly string[]
}

const CODE = /^[A-Za-z0-9_-]{1,16}$/

export function draftFor(
  family: Family,
  catalog: Catalog,
  machines: readonly string[] = [],
): ToolDraft {
  return {
    family,
    code: nextCode(family, catalog.resources),
    text: "",
    diameter: "",
    length: "",
    machines,
  }
}

function size(value: string): number | null | "bad" {
  if (value.trim() === "") return null
  const number = Number(value.replace(",", "."))
  return Number.isFinite(number) && number > 0 ? number : "bad"
}

export function draftErrors(draft: ToolDraft, catalog: Catalog): Set<string> {
  const errors = new Set<string>()
  const taken = catalog.resources.some(
    (tool) => tool.resource_id.toUpperCase() === draft.code.toUpperCase(),
  )
  if (!CODE.test(draft.code) || taken) errors.add("code")
  if (draft.text.trim() === "") errors.add("text")
  if (size(draft.diameter) === "bad") errors.add("diameter")
  if (size(draft.length) === "bad") errors.add("length")
  return errors
}

export function draftPayload(
  draft: ToolDraft,
  catalog: Catalog,
  fallback: string,
): Schemas["ResourceInput"] {
  const diameter = size(draft.diameter)
  const length = size(draft.length)
  return {
    resource_id: draft.code.trim(),
    category: categoryFor(draft.family, catalog.resources) ?? fallback,
    description: draft.text.trim(),
    diameter_mm: draft.family === "cutting" && typeof diameter === "number" ? diameter : null,
    work_length_mm: draft.family === "cutting" && typeof length === "number" ? length : null,
    machine_ids: [...draft.machines],
    note: "",
  }
}
