"use client"

import { useState } from "react"
import { useCatalog } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { ChecksSection } from "./checks-section"
import { MachinePanel } from "./machine-panel"
import { MachinePicker } from "./machine-picker"
import { defaultFocus, routeMachines } from "./machines"
import { RepairsList } from "./repairs-list"
import type { RunReport } from "./report"
import { RiskScene } from "./scene/risk-scene"

export interface RunRisksProps {
  readonly report: RunReport
}

export function RunRisks({ report }: RunRisksProps) {
  const { t } = useT()
  const catalog = useCatalog()
  const machines = routeMachines(report, catalog.data?.machines)
  const [chosen, setChosen] = useState<string | null>(null)
  const focus =
    chosen !== null && machines.some((machine) => machine.id === chosen)
      ? chosen
      : defaultFocus(machines)
  const focused = machines.find((machine) => machine.id === focus)
  return (
    <div className="flex min-w-0 flex-col gap-12">
      {machines.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong bg-sunken/40 px-6 py-12 text-center text-sm text-muted-foreground">
          {t("risks.noMachines")}
        </p>
      ) : (
        <section className="space-y-5">
          <div className="relative h-72 registration overflow-hidden rounded-xl border border-line bg-sunken/40 bg-[radial-gradient(ellipse_at_50%_85%,color-mix(in_oklch,var(--signal)_8%,transparent),transparent_70%)] sm:h-[26rem]">
            <RiskScene machines={machines} focus={focus} onSelect={setChosen} />
          </div>
          <MachinePicker machines={machines} focus={focus} onSelect={setChosen} />
        </section>
      )}
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        {focused !== undefined && (
          <MachinePanel machine={focused} modelVersion={report.forecast.model_version} />
        )}
        <div className="min-w-0 space-y-10">
          <ChecksSection checks={report.checks} />
          <RepairsList repairs={report.repairs} />
        </div>
      </div>
    </div>
  )
}
