import type { RunReport } from "@/lib/api"
import type { MessageKey } from "@/lib/i18n"

type Report = RunReport

export type RiskLevel = "low" | "medium" | "high"

export interface Rejection {
  readonly machineId: string
  readonly reason: MessageKey
}

const REASONS: readonly (readonly [string, MessageKey])[] = [
  ["machine_unavailable", "run.reason.machine_unavailable"],
  ["machine_not_listed", "run.reason.not_listed"],
  ["operation_not_in_machine_list", "run.reason.not_listed"],
  ["blank_exceeds", "run.reason.envelope"],
  ["forbidden", "run.reason.forbidden"],
  ["pinned_by_engineer", "run.reason.pinned"],
  ["machine_missing", "run.reason.missing"],
]

export function reasonKey(code: string): MessageKey {
  return REASONS.find(([prefix]) => code.startsWith(prefix))?.[1] ?? "run.reason.other"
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
      reason: reasonKey(candidate.rejected_because ?? ""),
    }))
}

export function blockedReasons(reason: string): Rejection[] {
  return reason
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.includes(":"))
    .map((part) => {
      const [machineId = "", code = ""] = part.split(":").map((value) => value.trim())
      return { machineId, reason: reasonKey(code) }
    })
}
