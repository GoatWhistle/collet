"use client"

import { BanIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { DriverBars } from "./driver-bars"
import { Level, TONE_TEXT } from "./level"
import { avoidedSteps, type RiskMachine } from "./machines"
import { probabilityText } from "./percent"
import { ReadingsPanel } from "./readings-panel"
import type { RunReport } from "./report"

const EASE_OUT = [0.22, 1, 0.36, 1] as const

export interface MachinePanelProps {
  readonly machine: RiskMachine
  readonly report: RunReport
}

function Forecast({ machine, report }: MachinePanelProps) {
  const { t, locale } = useT()
  const risk = machine.risk
  if (risk === null)
    return (
      <div className="space-y-3">
        <p className="text-headline text-muted-foreground">–</p>
        <Level tone="none" className="text-sm" />
        <p className="max-w-sm text-sm text-muted-foreground">{t("risks.noForecast")}</p>
      </div>
    )
  const percent = probabilityText(locale, risk.probability)
  const avoided = avoidedSteps(report, machine.id)
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {t("risks.probability", { hours: risk.horizon_h })}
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

export function MachinePanel({ machine, report }: MachinePanelProps) {
  const { t } = useT()
  return (
    <section aria-live="polite" className="min-w-0">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={machine.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: EASE_OUT } }}
          exit={{ opacity: 0, y: -4, transition: { duration: 0.14 } }}
          className="space-y-8"
        >
          <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="text-title">{machine.id}</h3>
            {machine.model !== null && (
              <span className="text-sm text-muted-foreground">{machine.model}</span>
            )}
            {!machine.available && (
              <span className="inline-flex items-center gap-1.5 text-sm text-warning">
                <BanIcon className="size-4" aria-hidden="true" />
                {t("risks.unavailable")}
              </span>
            )}
          </header>
          <Forecast machine={machine} report={report} />
        </motion.div>
      </AnimatePresence>
    </section>
  )
}
