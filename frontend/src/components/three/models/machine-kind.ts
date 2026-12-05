export type MachineKind = "mill" | "mill5" | "lathe" | "drill" | "inspection" | "transport"

export const MACHINE_KINDS: readonly MachineKind[] = [
  "mill",
  "mill5",
  "lathe",
  "drill",
  "inspection",
  "transport",
]

export const CNC_CODES: Record<MachineKind, string> = {
  mill: "CNC-F",
  mill5: "CNC-F5",
  lathe: "CNC-T",
  drill: "CNC-D",
  inspection: "-",
  transport: "-",
}

export interface MachineLike {
  readonly kind?: string | null
}

function isMachineKind(value: string | null | undefined): value is MachineKind {
  return MACHINE_KINDS.some((kind) => kind === value)
}

export function machineKind(machine: MachineLike): MachineKind {
  return isMachineKind(machine.kind) ? machine.kind : "mill"
}
