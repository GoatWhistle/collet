"use client"

import { TONE_BG, TONE_TEXT, toneOf } from "@/features/run/risks"
import type { RunReport } from "@/lib/api"
import { formatPercent, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Risk = RunReport["forecast"]["risks"][number]

export interface StationHeaderProps {
  readonly machine: string
  readonly risk: Risk | undefined
  readonly active: boolean
  readonly onSelect: (machine: string) => void
}

const ROW = "mt-3 flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5"

export function StationHeader({ machine, risk, active, onSelect }: StationHeaderProps) {
  const { t, locale } = useT()
  if (risk === undefined)
    return (
      <p className={ROW}>
        <span className="font-medium">{machine}</span>
      </p>
    )
  const tone = toneOf(risk.level)
  const value = formatPercent(locale, risk.probability)
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onSelect(machine)}
      className={cn(
        ROW,
        "text-left outline-none transition-colors duration-150 hover:bg-surface-3/70 focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "bg-signal/12 ring-1 ring-signal/40",
      )}
    >
      <span className="font-medium">{machine}</span>
      <span
        className={cn(
          "ml-auto inline-flex items-center gap-1.5 text-sm tabular-nums",
          TONE_TEXT[tone],
        )}
      >
        <span className={cn("size-2 rounded-full", TONE_BG[tone])} aria-hidden="true" />
        <span aria-hidden="true">{value}</span>
        <span className="sr-only">
          {t("run.step.risk", { value, hours: String(risk.horizon_h) })}
        </span>
      </span>
    </button>
  )
}
