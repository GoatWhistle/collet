"use client"

import { useMemo } from "react"
import { type RunReport, useRunComparison } from "@/lib/api"

export interface RunChanges {
  readonly before: ReadonlyMap<string, string | null>
  readonly switched: readonly (readonly [string, boolean])[]
  readonly moved: number
  readonly lost: number
  readonly added: number
  readonly parent: string
}

export function useChanges(report: RunReport): RunChanges | null {
  const parent = report.parent_run_id ?? null
  const comparison = useRunComparison(parent, report.run_id)
  const data = comparison.data
  return useMemo(() => {
    if (parent === null || data === undefined) return null
    const steps = data.steps
    return {
      before: new Map(steps.map((step) => [step.operation_id, step.before ?? null])),
      switched: data.availability_changes.map(
        ([machine, , now]) => [String(machine), now === true] as const,
      ),
      moved: steps.filter((step) => step.before !== null && step.after !== null).length,
      lost: steps.filter((step) => step.after === null).length,
      added: steps.filter((step) => step.before === null).length,
      parent,
    }
  }, [parent, data])
}
