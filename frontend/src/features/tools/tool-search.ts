import type { CatalogResource } from "@/lib/api"

function numberIn(query: string): number | null {
  const found = query.replace(",", ".").match(/\d+(\.\d+)?/)
  return found === null ? null : Number(found[0])
}

export function matchesTool(tool: CatalogResource, query: string): boolean {
  const text = query.trim().toLowerCase()
  if (text === "") return true
  if (tool.resource_id.toLowerCase().includes(text)) return true
  if (tool.description.toLowerCase().includes(text)) return true
  const size = numberIn(text)
  return size !== null && /[øo⌀d]/i.test(text) && tool.diameter_mm === size
}
