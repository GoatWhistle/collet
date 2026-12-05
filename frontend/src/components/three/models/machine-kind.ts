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
  readonly cnc_type: string
  readonly operation_ids: readonly string[]
  readonly tool_slots: number
}

export function machineKind(machine: MachineLike): MachineKind {
  const code = machine.cnc_type.toUpperCase()
  if (code.endsWith("F5")) return "mill5"
  if (code.endsWith("-F") || code.endsWith("F")) return "mill"
  if (code.endsWith("-T")) return "lathe"
  if (code.endsWith("-D")) return "drill"
  if (machine.operation_ids.includes("OP15")) return "transport"
  return machine.tool_slots === 0 && machine.operation_ids.includes("OP15")
    ? "transport"
    : "inspection"
}
