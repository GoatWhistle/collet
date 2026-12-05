import { type MachineKind, machineKind } from "@/components/three"
import type { CatalogMachine } from "@/lib/api"
import type { Risk, RunReport } from "./report"

export type Tone = "success" | "warning" | "danger" | "none"

export interface RiskMachine {
  readonly id: string
  readonly model: string | null
  readonly kind: MachineKind
  readonly risk: Risk | null
  readonly tone: Tone
  readonly available: boolean
}

const TONES: Record<string, Tone> = { low: "success", medium: "warning", high: "danger" }

export function toneOf(level: string): Tone {
  return TONES[level] ?? "warning"
}

function fallbackKind(report: RunReport, id: string): MachineKind {
  const kinds = report.steps.filter((step) => step.machine_id === id).map((step) => step.kind)
  if (kinds.includes("transport")) return "transport"
  if (kinds.includes("control")) return "inspection"
  return "mill"
}

export function routeMachines(
  report: RunReport,
  catalog: readonly CatalogMachine[] | undefined,
): RiskMachine[] {
  const forecast = report.forecast.risks.map((risk) => risk.machine_id)
  const source =
    forecast.length > 0 ? forecast : [...new Set(report.steps.map((step) => step.machine_id))]
  return source.map((id) => {
    const machine = catalog?.find((item) => item.machine_id === id)
    const risk = report.forecast.risks.find((item) => item.machine_id === id) ?? null
    return {
      id,
      model: machine?.model ?? null,
      kind: machine === undefined ? fallbackKind(report, id) : machineKind(machine),
      risk,
      tone: risk === null ? "none" : toneOf(risk.level),
      available: report.availability.find((entry) => entry[0] === id)?.[1] !== false,
    }
  })
}

export function defaultFocus(machines: readonly RiskMachine[]): string | null {
  let best: RiskMachine | null = null
  for (const machine of machines)
    if (
      machine.risk !== null &&
      (best?.risk == null || machine.risk.probability > best.risk.probability)
    )
      best = machine
  return best?.id ?? machines[0]?.id ?? null
}

export function avoidedSteps(report: RunReport, machineId: string): string[] {
  return report.steps
    .filter(
      (step) =>
        step.machine_id !== machineId &&
        step.reason.code === "min_risk_and_setups" &&
        step.candidates.some((item) => item.machine_id === machineId && item.eligible),
    )
    .map((step) => step.number)
}
