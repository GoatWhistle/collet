import type { ControlRow } from "../report"

const RANGE = /(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)/
const TIGHT_MM = 0.05

export function isPrecise(criterion: string): boolean {
  const match = RANGE.exec(criterion)
  if (match === null) return false
  const low = Number((match[1] ?? "").replace(",", "."))
  const high = Number((match[2] ?? "").replace(",", "."))
  return Number.isFinite(low) && Number.isFinite(high) && high > low && high - low <= TIGHT_MM
}

export interface ControlGroup {
  readonly element: string
  readonly rows: ControlRow[]
}

export function groupByElement(rows: readonly ControlRow[]): ControlGroup[] {
  const groups: ControlGroup[] = []
  for (const row of rows) {
    const last = groups.at(-1)
    if (last?.element === row.element_id) last.rows.push(row)
    else groups.push({ element: row.element_id, rows: [row] })
  }
  return groups
}
