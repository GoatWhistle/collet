import type { RunReport } from "@/lib/api"

type Report = RunReport

export type RiskLevel = "low" | "medium" | "high"

export interface Rejection {
  readonly machineId: string
  readonly code: string
}

export function stepTools(report: Report, operationId: string, number: string): string[] {
  const card = report.cards.find(
    (item) => item.operation_id === operationId && item.number === number,
  )
  const tools =
    card?.transitions.flatMap((transition) =>
      transition.tool === null ? [] : [transition.tool.description],
    ) ?? []
  return [...new Set(tools)]
}

export function machineRisk(report: Report, machineId: string) {
  return report.forecast.risks.find((risk) => risk.machine_id === machineId) ?? null
}

export function alternatives(step: RunReport["steps"][number]): Rejection[] {
  return step.candidates
    .filter(
      (candidate) =>
        candidate.machine_id !== step.machine_id && candidate.rejected_because !== null,
    )
    .map((candidate) => ({
      machineId: candidate.machine_id,
      code: candidate.rejected_because ?? "",
    }))
}

export function blockedReasons(reason: string): Rejection[] {
  return reason
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.includes(":"))
    .map((part) => {
      const [machineId = "", ...rest] = part.split(":").map((value) => value.trim())
      const code = rest.join(":")
      return { machineId, code }
    })
}
