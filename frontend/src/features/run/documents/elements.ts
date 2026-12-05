import type { RunReport } from "./report"

export function elementNames(report: RunReport): ReadonlyMap<string, string> {
  const names = new Map<string, string>()
  for (const row of report.requirements)
    if (!names.has(row.element_id) && row.feature_type !== "")
      names.set(row.element_id, row.feature_type)
  return names
}
