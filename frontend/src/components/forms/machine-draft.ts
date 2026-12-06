import { CNC_CODES, type MachineKind, machineKind } from "@/components/three"
import type { CatalogMachine, Schemas } from "@/lib/api"

export interface MachineDraft {
  readonly kind: MachineKind
  readonly id: string
  readonly model: string
  readonly operations: readonly string[]
  readonly capacity: readonly [string, string, string]
  readonly toolSlots: string
  readonly rpm: string
  readonly like: string | null
}

export const ID_PATTERN = /^[A-Za-z0-9_-]{1,16}$/

export function nextMachineId(machines: readonly CatalogMachine[]): string {
  const taken = new Set(machines.map((machine) => machine.machine_id))
  for (let index = 1; index < 100; index += 1) {
    const id = `M${String(index).padStart(2, "0")}`
    if (!taken.has(id)) return id
  }
  return ""
}

export function draftFor(kind: MachineKind, machines: readonly CatalogMachine[]): MachineDraft {
  const like = machines.find((machine) => machineKind(machine) === kind) ?? null
  const size = like?.capacity_mm ?? [300, 220, 250]
  return {
    kind,
    id: nextMachineId(machines),
    model: "",
    operations: like?.operation_ids ?? [],
    capacity: [String(size[0]), String(size[1]), String(size[2])],
    toolSlots: String(like?.tool_slots ?? 12),
    rpm: like?.max_spindle_rpm === null || like === null ? "" : String(like.max_spindle_rpm),
    like: like?.machine_id ?? null,
  }
}

function positive(value: string): number | null {
  const number = Number(value.replace(",", "."))
  return Number.isFinite(number) && number > 0 ? number : null
}

export function draftErrors(draft: MachineDraft, taken: ReadonlySet<string>): Set<string> {
  const errors = new Set<string>()
  if (!ID_PATTERN.test(draft.id) || taken.has(draft.id)) errors.add("id")
  if (draft.model.trim() === "") errors.add("model")
  if (draft.operations.length === 0) errors.add("operations")
  if (draft.capacity.some((value) => positive(value) === null)) errors.add("capacity")
  if (
    positive(draft.toolSlots) === null &&
    draft.kind !== "inspection" &&
    draft.kind !== "transport"
  )
    errors.add("toolSlots")
  return errors
}

export function draftPayload(draft: MachineDraft, equipmentType: string): Schemas["MachineInput"] {
  const [x, y, z] = draft.capacity.map((value) => positive(value) ?? 1)
  return {
    machine_id: draft.id,
    model: draft.model.trim(),
    equipment_type: equipmentType,
    cnc_type: CNC_CODES[draft.kind],
    available: true,
    load_pct: 0,
    operation_ids: [...draft.operations],
    capacity_mm: [x ?? 1, y ?? 1, z ?? 1],
    tool_slots: Math.max(1, Math.round(positive(draft.toolSlots) ?? 1)),
    max_spindle_rpm: positive(draft.rpm),
    constraints: "",
    like_machine_id: draft.like,
  }
}
