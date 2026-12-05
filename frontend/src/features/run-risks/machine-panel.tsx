"use client"

import { BanIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { formatDateTime, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { DriverBars } from "./driver-bars"
import { Level, TONE_TEXT } from "./level"
import type { RiskMachine } from "./machines"
import { probabilityText } from "./percent"
import { ReadingsPanel } from "./readings-panel"

const EASE_OUT = [0.22, 1, 0.36, 1] as const

export interface MachinePanelProps {
  readonly machine: RiskMachine
  readonly modelVersion: string
}

function Forecast({ machine, modelVersion }: MachinePanelProps) {
  const { t, locale } = useT()
  const risk = machine.risk
  if (risk === null)
    return (
      <div className="space-y-3">
        <p className="text-6xl font-light tracking-tight text-muted-foreground">–</p>
        <Level tone="none" className="text-sm" />
        <p className="max-w-sm text-sm text-muted-foreground">{t("risks.noForecast")}</p>
      </div>
    )
  const percent = probabilityText(locale, risk.probability)
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {t("risks.probability", { hours: risk.horizon_h })}
        </p>
        <p
          className={cn(
            "font-heading text-6xl font-light tracking-[-0.04em] tabular-nums sm:text-7xl",
            TONE_TEXT[machine.tone],
          )}
        >
          {percent.below && <span className="mr-2 align-middle text-3xl">&lt;</span>}
          {percent.value}
        </p>
        <Level tone={machine.tone} className="text-sm" />
      </div>
      <DriverBars drivers={risk.drivers} tone={machine.tone} />
      <ReadingsPanel machineId={machine.id} until={risk.last_reading_at ?? risk.computed_at} />
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {risk.last_reading_at !== null && (
          <span>
            {t("risks.lastReading", { date: formatDateTime(locale, risk.last_reading_at) })}{" "}
            {t("risks.usedReadings", { count: risk.used_readings })}
          </span>
        )}
        <span className="font-mono">{t("risks.model", { version: modelVersion })}</span>
      </p>
    </div>
  )
}

export function MachinePanel({ machine, modelVersion }: MachinePanelProps) {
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
            <h3 className="font-mono text-2xl font-medium">{machine.id}</h3>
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
          <Forecast machine={machine} modelVersion={modelVersion} />
        </motion.div>
      </AnimatePresence>
    </section>
  )
}
