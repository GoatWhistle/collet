"use client"

import { motion } from "motion/react"
import { useId } from "react"
import { formatNumber, type MessageKey, useT } from "@/lib/i18n"
import { areaPath, CHART_HEIGHT, CHART_WIDTH, flaggedPath, linePath, topOf } from "./chart-path"
import { type ZoneBand, ZoneLetters, ZoneScale } from "./zone-scale"
import { ZONES } from "./zones"

const EASE = [0.22, 1, 0.36, 1] as const

export interface Trace {
  readonly values: readonly number[]
  readonly flags: readonly boolean[]
  readonly duration: number
}

function share(value: number, top: number): number {
  return Math.min(value, top) / top
}

export function ZoneChart({
  trace,
  zone,
  flagLabel,
}: {
  readonly trace: Trace
  readonly zone: string
  readonly flagLabel: MessageKey | null
}) {
  const { t, locale } = useT()
  const gradient = useId()
  const top = topOf(trace.values)
  const flagged = flagLabel === null ? "" : flaggedPath(trace.values, trace.flags, top)
  const bands: ZoneBand[] = ZONES.map((meta) => ({
    meta,
    low: share(meta.from, top),
    high: share(meta.to, top),
  }))
  const seconds = (value: number) =>
    t("vibration.seconds", { value: formatNumber(locale, value, value > 0 && value < 10 ? 1 : 0) })
  return (
    <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_1.25rem] gap-x-3 gap-y-2 text-xs text-muted-foreground tabular-nums">
      <ZoneScale bands={bands} top={top} />
      <div className="relative h-52">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          role="img"
          aria-label={t("vibration.chart")}
        >
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" style={{ stopColor: "var(--signal)", stopOpacity: 0.32 }} />
              <stop offset="1" style={{ stopColor: "var(--signal)", stopOpacity: 0.02 }} />
            </linearGradient>
          </defs>
          {bands.slice(1).map(({ meta, low }) => (
            <line
              key={meta.name}
              x1="0"
              x2={CHART_WIDTH}
              y1={CHART_HEIGHT - low * CHART_HEIGHT}
              y2={CHART_HEIGHT - low * CHART_HEIGHT}
              className="stroke-line-loud"
              strokeDasharray="4 5"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <line
            x1="0"
            x2={CHART_WIDTH}
            y1={CHART_HEIGHT}
            y2={CHART_HEIGHT}
            className="stroke-line-loud"
            vectorEffect="non-scaling-stroke"
          />
          <motion.path
            d={areaPath(trace.values, top)}
            fill={`url(#${gradient})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, ease: EASE }}
          />
          <motion.path
            d={linePath(trace.values, top)}
            fill="none"
            className="stroke-signal-ink"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.24, ease: EASE }}
          />
          {flagged !== "" && (
            <path
              d={flagged}
              fill="none"
              className="stroke-danger"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
      </div>
      <ZoneLetters bands={bands} zone={zone} />
      <span />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="whitespace-nowrap">{seconds(0)}</span>
        {flagged !== "" && flagLabel !== null && <Legend flagLabel={flagLabel} />}
        <span className="whitespace-nowrap">{seconds(trace.duration)}</span>
      </div>
      <span />
    </div>
  )
}

function Legend({ flagLabel }: { readonly flagLabel: MessageKey }) {
  const { t } = useT()
  return (
    <span className="flex items-center gap-4 max-sm:order-last max-sm:w-full">
      <span className="flex items-center gap-1.5 whitespace-nowrap">
        <span className="h-0.5 w-4 rounded-full bg-signal-ink" aria-hidden="true" />
        {t("vibration.legend.recording")}
      </span>
      <span className="flex items-center gap-1.5 whitespace-nowrap">
        <span className="h-1 w-4 rounded-full bg-danger" aria-hidden="true" />
        {t(flagLabel)}
      </span>
    </span>
  )
}
