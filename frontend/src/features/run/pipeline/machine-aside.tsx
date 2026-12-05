"use client"

import { MachineForecast, ModelLine, type RiskMachine } from "@/features/run/risks"
import type { RunReport } from "@/lib/api"
import { SidePanel } from "./side-panel"

export interface MachineAsideProps {
  readonly report: RunReport
  readonly machine: RiskMachine
  readonly onClose: () => void
}

export function MachineAside({ report, machine, onClose }: MachineAsideProps) {
  return (
    <SidePanel
      contentKey={machine.id}
      onClose={onClose}
      title={
        <h2 className="flex flex-wrap items-baseline gap-x-3">
          <span className="text-title">{machine.id}</span>
          {machine.model !== null && (
            <span className="text-sm text-muted-foreground">{machine.model}</span>
          )}
        </h2>
      }
    >
      <MachineForecast machine={machine} report={report} />
      <ModelLine report={report} />
    </SidePanel>
  )
}
