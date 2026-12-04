import { type MachineKind, machineKind } from "@/components/three"
import type { CatalogMachine } from "@/lib/api"

export type Role = "mill" | "inspection" | "transport"

const ROLE_KINDS: Record<Role, readonly MachineKind[]> = {
  mill: ["mill", "mill5"],
  inspection: ["inspection"],
  transport: ["transport"],
}

export const ROUTE_ORDER: readonly MachineKind[] = [
  "mill",
  "mill5",
  "lathe",
  "drill",
  "inspection",
  "transport",
]

export function missingRoles(
  machines: readonly CatalogMachine[],
  selected: readonly string[],
): Role[] {
  const chosen = new Set(selected)
  const kinds = new Set(
    machines.filter((machine) => chosen.has(machine.machine_id)).map((m) => machineKind(m)),
  )
  return (Object.keys(ROLE_KINDS) as Role[]).filter(
    (role) => !ROLE_KINDS[role].some((kind) => kinds.has(kind)),
  )
}
