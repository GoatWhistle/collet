"use client"

import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { Level, TONE_TEXT } from "./level"
import type { RiskMachine } from "./machines"
import { probabilityText } from "./percent"
import { ReadingsPanel } from "./readings-panel"
import type { RunReport } from "./report"

export interface MachinePanelProps {
  readonly machine: RiskMachine
  readonly report: RunReport
}

export function machineLoad(report: RunReport, machineId: string): number | null {
  const entry = (report.load ?? []).find((row) => row[0] === machineId)
  return entry === undefined ? null : Number(entry[1])
}

export function MachineForecast({ machine, report }: MachinePanelProps) {
  const { t, locale } = useT()
  const risk = machine.risk
  const percent = risk === null ? null : probabilityText(locale, risk.probability)
  return (
    <div className="grid gap-6">
      <div className="grid gap-1.5">
        <span className="text-xs text-muted-foreground">
          {t("risks.metrics.risk", { hours: risk?.horizon_h ?? 24 })}
        </span>
        {percent === null ? (
          <span className="text-sm text-muted-foreground">{t("risks.level.none")}</span>
        ) : (
          <span
            className={cn(
              "py-1 text-5xl leading-none font-semibold tracking-tight tabular-nums",
              TONE_TEXT[machine.tone],
            )}
          >
            {percent.below && <span className="mr-1">&lt;</span>}
            {percent.value}
          </span>
        )}
        {percent !== null && <Level tone={machine.tone} className="text-sm" />}
      </div>
      <ReadingsPanel
        machineId={machine.id}
        until={risk?.last_reading_at ?? risk?.computed_at ?? report.created_at}
        load={machineLoad(report, machine.id)}
      />
    </div>
  )
}
