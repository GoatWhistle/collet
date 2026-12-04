import { useMemo } from "react"
import { useCatalog } from "@/entities/reference"
import type { Availability, SwitchMachine } from "@/entities/run"

export function useMachineOptions(): {
  readonly machines: readonly SwitchMachine[]
  readonly defaults: Availability
} {
  const catalog = useCatalog()
  return useMemo(() => {
    const list = catalog.data?.machines ?? []
    return {
      machines: list.map((m) => ({ id: m.machine_id, hint: m.equipment_type })),
      defaults: Object.fromEntries(list.map((m) => [m.machine_id, m.available])),
    }
  }, [catalog.data])
}
