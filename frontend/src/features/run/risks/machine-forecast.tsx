"use client"

import { formatDateTime, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { DriverBars } from "./driver-bars"
import { Level, TONE_TEXT } from "./level"
import { avoidedSteps, type RiskMachine } from "./machines"
import { probabilityText } from "./percent"
import { ReadingsPanel } from "./readings-panel"
import type { RunReport } from "./report"

export interface MachinePanelProps {
  readonly machine: RiskMachine
  readonly report: RunReport
}

export function MachineForecast({ machine, report }: MachinePanelProps) {
  const { t, locale } = useT()
  const risk = machine.risk
  if (risk === null)
    return (
      <p className="max-w-sm text-sm text-pretty text-muted-foreground">{t("risks.noForecast")}</p>
    )
  const percent = probabilityText(locale, risk.probability)
  const avoided = avoidedSteps(report, machine.id)
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {t("risks.probability", {
            hours: risk.horizon_h,
            time: formatDateTime(locale, risk.computed_at),
          })}
        </p>
        <p className={cn("text-headline tabular-nums", TONE_TEXT[machine.tone])}>
          {percent.below && <span className="mr-1">&lt;</span>}
          {percent.value}
        </p>
        <Level tone={machine.tone} className="text-sm" />
        {avoided.length > 0 && (
          <p className="max-w-md text-pretty">
            {t("risks.avoided", { operations: avoided.join(", ") })}
          </p>
        )}
      </div>
      <DriverBars drivers={risk.drivers} tone={machine.tone} />
      <ReadingsPanel machineId={machine.id} until={risk.last_reading_at ?? risk.computed_at} />
    </div>
  )
}
