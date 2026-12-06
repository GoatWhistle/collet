import { type DocumentTab, documentTab } from "@/features/run/documents"
import type { RunReport } from "@/lib/api"

export interface RunLocation {
  readonly step: number | null
  readonly machine: string | null
  readonly agents: boolean
  readonly graph: string | null
  readonly document: DocumentTab | null
  readonly operation: string | null
}

function stepIndex(report: RunReport, params: URLSearchParams): number | null {
  const raw = params.get("step")
  const number = Number(raw)
  if (raw !== null && Number.isInteger(number) && number >= 0) return number
  const op = params.get("op")
  if (op === null) return null
  const index = report.steps.findIndex((step) => step.number === op || step.operation_id === op)
  return index === -1 ? null : index
}

export function readLocation(params: URLSearchParams, report: RunReport): RunLocation {
  const machine = params.get("machine")
  return {
    step: machine === null ? stepIndex(report, params) : null,
    machine,
    agents: params.get("agents") === "1",
    graph: params.get("graph"),
    document: documentTab(params.get("doc")),
    operation: params.get("op"),
  }
}
