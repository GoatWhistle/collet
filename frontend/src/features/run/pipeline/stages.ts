import type { StageCut } from "@/components/three/part"
import type { RunReport } from "@/lib/api"

type Report = RunReport

export type StageKind = "blank" | "machining" | "transport" | "control" | "blocked"

export interface StageData {
  readonly key: string
  readonly index: number
  readonly kind: StageKind
  readonly number: string
  readonly operationId: string
  readonly name: string
  readonly machineId: string | null
  readonly elementIds: readonly string[]
  readonly shape: number
  readonly traced: boolean
  readonly flipped: boolean
  readonly position: readonly [number, number, number]
}

export interface StageLayout {
  readonly size: number
  readonly span: number
  readonly turned: boolean
  readonly pitch: number
}

export const PART_SIZE = 2
const GAP = 0.6
const BLOCKED_GAP = 0.8

export function layoutOf(report: Report): StageLayout {
  const [x = 1, y = 1, z = 1] = report.task.part_mm
  const span = Math.max(x, y, z, 1)
  const turned = x > y
  return {
    size: PART_SIZE,
    span,
    turned,
    pitch: (Math.min(x, y) / span) * PART_SIZE + GAP,
  }
}

function matchesOf(report: Report, elementIds: readonly string[]) {
  const wanted = new Set(elementIds)
  return report.geometry.matches.filter((match) => wanted.has(match.element_id))
}

function facesOf(report: Report, elementIds: readonly string[]): Set<string> {
  return new Set(matchesOf(report, elementIds).flatMap((match) => match.face_ids))
}

function isEnvelope(report: Report, elementIds: readonly string[]): boolean {
  return matchesOf(report, elementIds).some(
    (match) => match.status === "matched" && match.face_ids.length === 0,
  )
}

function kindOf(value: string): StageKind {
  return value === "transport" || value === "control" ? value : "machining"
}

export function buildStages(report: Report): StageData[] {
  const { pitch } = layoutOf(report)
  const routed = report.steps.length
  const count = 1 + routed + report.blocked.length
  const width = (count - 1) * pitch + (report.blocked.length > 0 ? BLOCKED_GAP : 0)
  const place = (index: number): readonly [number, number, number] => [
    index * pitch + (index > routed ? BLOCKED_GAP : 0) - width / 2,
    0,
    0,
  ]
  const blank: StageData = {
    key: "blank",
    index: 0,
    kind: "blank",
    number: "",
    operationId: "",
    name: "",
    machineId: null,
    elementIds: [],
    shape: 0,
    traced: false,
    flipped: false,
    position: place(0),
  }
  const steps = report.steps.map((step, order): StageData => {
    const matches = matchesOf(report, step.element_ids).filter((match) => match.face_ids.length > 0)
    const kind = kindOf(step.kind)
    return {
      key: `${step.number}-${step.operation_id}`,
      index: order + 1,
      kind,
      number: step.number,
      operationId: step.operation_id,
      name: step.name,
      machineId: step.machine_id,
      elementIds: step.element_ids,
      shape: order + 1,
      traced: kind === "machining" && step.element_ids.includes("*"),
      flipped: matches.length > 0 && matches.every((match) => match.side === "bottom"),
      position: place(order + 1),
    }
  })
  const blocked = report.blocked.map(
    (operation, order): StageData => ({
      key: `blocked-${operation.operation_id}`,
      index: routed + 1 + order,
      kind: "blocked",
      number: "",
      operationId: operation.operation_id,
      name: operation.name,
      machineId: null,
      elementIds: operation.element_ids,
      shape: routed,
      traced: false,
      flipped: false,
      position: place(routed + 1 + order),
    }),
  )
  return [blank, ...steps, ...blocked]
}

export function stageCuts(report: Report): {
  readonly cuts: StageCut[]
  readonly reserved: Set<string>
} {
  const known = [...report.steps, ...report.blocked].some((item) =>
    isEnvelope(report, item.element_ids),
  )
  const first = report.steps.findIndex((step) => kindOf(step.kind) === "machining")
  const cuts = report.steps.map((step, order): StageCut => {
    const card = report.cards.find(
      (item) => item.operation_id === step.operation_id && item.number === step.number,
    )
    return {
      faces: facesOf(report, step.element_ids),
      envelope: isEnvelope(report, step.element_ids) || (!known && order === first),
      toolDiameters:
        card?.transitions.flatMap((transition) => transition.tool?.diameter_mm ?? []) ?? [],
    }
  })
  const reserved = new Set(
    report.blocked.flatMap((operation) => [...facesOf(report, operation.element_ids)]),
  )
  return { cuts, reserved }
}

export function stageSpan(stages: readonly StageData[], layout: StageLayout): number {
  const first = stages[0]?.position[0] ?? 0
  const last = stages.at(-1)?.position[0] ?? 0
  return Math.abs(last - first) + layout.pitch
}
