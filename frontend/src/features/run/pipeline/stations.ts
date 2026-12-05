import { type MachineKind, machineKind } from "@/components/three"
import type { CatalogMachine, RunReport } from "@/lib/api"

type Report = RunReport

export interface StationData {
  readonly key: string
  readonly index: number
  readonly number: string
  readonly operationId: string
  readonly name: string
  readonly machineId: string | null
  readonly kind: MachineKind | null
  readonly elementIds: readonly string[]
  readonly faces: ReadonlySet<string>
  readonly position: readonly [number, number, number]
}

export const PITCH = 3.1
const BLOCKED_GAP = 1.2
const ARC = 0.045

function facesOf(report: Report, elementIds: readonly string[]): ReadonlySet<string> {
  const wanted = new Set(elementIds)
  return new Set(
    report.geometry.matches
      .filter((match) => wanted.has(match.element_id))
      .flatMap((match) => match.face_ids),
  )
}

function place(slot: number, count: number): readonly [number, number, number] {
  const offset = slot - (count - 1) / 2
  return [offset * PITCH, 0, -ARC * offset * offset * PITCH]
}

export function buildStations(report: Report, machines: readonly CatalogMachine[]): StationData[] {
  const byId = new Map(machines.map((machine) => [machine.machine_id, machine]))
  const blockedSlots = report.blocked.length === 0 ? 0 : report.blocked.length + BLOCKED_GAP
  const count = report.steps.length + blockedSlots
  const routed = report.steps.map((step, index) => {
    const machine = byId.get(step.machine_id)
    return {
      key: `${step.number}-${step.operation_id}`,
      index,
      number: step.number,
      operationId: step.operation_id,
      name: step.name,
      machineId: step.machine_id,
      kind: machine === undefined ? null : machineKind(machine),
      elementIds: step.element_ids,
      faces: facesOf(report, step.element_ids),
      position: place(index, count),
    }
  })
  const blocked = report.blocked.map((operation, offset) => {
    const index = report.steps.length + offset
    return {
      key: `blocked-${operation.operation_id}`,
      index,
      number: "",
      operationId: operation.operation_id,
      name: operation.name,
      machineId: null,
      kind: null,
      elementIds: operation.element_ids,
      faces: facesOf(report, operation.element_ids),
      position: place(index + BLOCKED_GAP, count),
    }
  })
  return [...routed, ...blocked]
}

export function routeSpan(stations: readonly StationData[]): number {
  const first = stations[0]?.position[0] ?? 0
  const last = stations.at(-1)?.position[0] ?? 0
  return Math.abs(last - first) + PITCH
}
