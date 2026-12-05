import type { RouteStepData } from "../report"

export interface Station {
  readonly kind: "station"
  readonly machine: string
  readonly workplace: string
  readonly stepKind: string
  readonly steps: RouteStepData[]
}

export interface Move {
  readonly kind: "move"
  readonly step: RouteStepData
}

export type RouteItem = Station | Move

export function routeItems(steps: readonly RouteStepData[]): RouteItem[] {
  const items: RouteItem[] = []
  for (const step of steps) {
    if (step.kind === "transport") {
      items.push({ kind: "move", step })
      continue
    }
    const last = items.at(-1)
    if (last?.kind === "station" && last.machine === step.machine_id) last.steps.push(step)
    else
      items.push({
        kind: "station",
        machine: step.machine_id,
        workplace: step.workplace,
        stepKind: step.kind,
        steps: [step],
      })
  }
  return items
}
