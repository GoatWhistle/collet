import type { BlockedOperation, ElementMatch, RouteStep, RunReport } from "../run.types"

export type StationKind = "blank" | "machining" | "transport" | "control" | "part" | "blocked"

export interface Station {
  readonly key: string
  readonly kind: StationKind
  readonly machine: string | null
  readonly workplace: string
  readonly steps: readonly RouteStep[]
  readonly blocked: readonly BlockedOperation[]
}

const STEP_KINDS: Readonly<Record<string, StationKind>> = {
  machining: "machining",
  transport: "transport",
  control: "control",
}

function endpoint(kind: "blank" | "part"): Station {
  return { key: kind, kind, machine: null, workplace: "", steps: [], blocked: [] }
}

export function stationsOf(report: Pick<RunReport, "steps" | "blocked">): Station[] {
  const groups: { machine: string; steps: RouteStep[] }[] = []
  for (const step of report.steps) {
    const last = groups.at(-1)
    if (last !== undefined && last.machine === step.machine_id) last.steps.push(step)
    else groups.push({ machine: step.machine_id, steps: [step] })
  }
  const stations = groups.flatMap(({ machine, steps }): Station[] => {
    const [first] = steps
    if (first === undefined) return []
    return [
      {
        key: first.number,
        kind: STEP_KINDS[first.kind] ?? "machining",
        machine,
        workplace: first.workplace,
        steps,
        blocked: [],
      },
    ]
  })
  const tail: Station[] =
    report.blocked.length === 0
      ? []
      : [
          {
            key: "blocked",
            kind: "blocked",
            machine: null,
            workplace: "",
            steps: [],
            blocked: report.blocked,
          },
        ]
  return [endpoint("blank"), ...stations, endpoint("part"), ...tail]
}

export function stationFaces(
  station: Station,
  matches: readonly ElementMatch[],
): ReadonlySet<string> {
  const elements = new Set([
    ...station.steps.flatMap((step) => step.element_ids),
    ...station.blocked.flatMap((operation) => operation.element_ids),
  ])
  return new Set(
    matches.filter((match) => elements.has(match.element_id)).flatMap((match) => match.face_ids),
  )
}
