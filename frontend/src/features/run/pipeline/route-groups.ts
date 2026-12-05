import type { StageData } from "./stages"

export type RouteGroup =
  | { readonly kind: "blank"; readonly stage: StageData }
  | { readonly kind: "station"; readonly machine: string; readonly stages: StageData[] }
  | { readonly kind: "move"; readonly stage: StageData }
  | { readonly kind: "blocked"; readonly stages: StageData[] }

export function routeGroups(stages: readonly StageData[]): RouteGroup[] {
  const groups: RouteGroup[] = []
  for (const stage of stages) {
    const last = groups.at(-1)
    if (stage.kind === "blank") groups.push({ kind: "blank", stage })
    else if (stage.kind === "transport") groups.push({ kind: "move", stage })
    else if (stage.kind === "blocked") {
      if (last?.kind === "blocked") last.stages.push(stage)
      else groups.push({ kind: "blocked", stages: [stage] })
    } else if (last?.kind === "station" && last.machine === stage.machineId) last.stages.push(stage)
    else groups.push({ kind: "station", machine: stage.machineId ?? "", stages: [stage] })
  }
  return groups
}

export function nextStation(groups: readonly RouteGroup[], from: number): string | null {
  for (const group of groups.slice(from + 1)) if (group.kind === "station") return group.machine
  return null
}
