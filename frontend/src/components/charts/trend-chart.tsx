"use client"

import { motion } from "motion/react"
import { useId } from "react"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import {
  lastPoint,
  rangeOf,
  TREND_HEIGHT,
  TREND_WIDTH,
  trendArea,
  trendLine,
  yOf,
} from "./trend-path"

const EASE = [0.22, 1, 0.36, 1] as const

export type LimitTone = "warning" | "danger"

export interface Limit {
  readonly value: number
  readonly tone: LimitTone
}

export interface TrendChartProps {
  readonly label: string
  readonly values: readonly number[]
  readonly from: string
  readonly to: string
  readonly digits: number
  readonly unit: string
  readonly fromZero?: boolean
  readonly limits?: readonly Limit[]
}

const STOP: Record<LimitTone, string> = { warning: "var(--warning)", danger: "var(--danger)" }
const LINE: Record<LimitTone, string> = { warning: "stroke-warning", danger: "stroke-danger" }

interface Stop {
  readonly key: string
  readonly offset: number
  readonly color: string
}

function stopsOf(limits: readonly Limit[], offset: (value: number) => number): Stop[] {
  const sorted = [...limits].sort((a, b) => b.value - a.value)
  const top = sorted[0]
  if (top === undefined) return []
  const stops: Stop[] = [{ key: "top", offset: 0, color: STOP[top.tone] }]
  sorted.forEach((limit, index) => {
    const below = sorted[index + 1]
    const at = offset(limit.value)
    stops.push({ key: `${limit.value}-a`, offset: at, color: STOP[limit.tone] })
    stops.push({
      key: `${limit.value}-b`,
      offset: at,
      color: below === undefined ? "var(--signal-ink)" : STOP[below.tone],
    })
  })
  stops.push({ key: "bottom", offset: 1, color: "var(--signal-ink)" })
  return stops
}

export function TrendChart({
  label,
  values,
  from,
  to,
  digits,
  unit,
  fromZero = false,
  limits = [],
}: TrendChartProps) {
  const { locale } = useT()
  const id = useId()
  const range = rangeOf(values, fromZero, limits[0]?.value ?? 0)
  const last = lastPoint(values, range)
  const visible = limits.filter((limit) => limit.value < range.high)
  const offset = (value: number) => yOf(value, range) / TREND_HEIGHT
  return (
    <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[0.6875rem] text-muted-foreground tabular-nums">
      <div className="relative">
        <span className="absolute top-0 right-0 -translate-y-1/2">
          {formatNumber(locale, range.high, digits > 0 ? 1 : 0)}
        </span>
        <span className="absolute right-0 bottom-0 translate-y-1/2">
          {formatNumber(locale, range.low, digits > 0 ? 1 : 0)}
        </span>
      </div>
      <div className="relative h-28">
        <svg
          viewBox={`0 0 ${TREND_WIDTH} ${TREND_HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          role="img"
          aria-label={label}
        >
          <defs>
            <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" style={{ stopColor: "var(--signal)", stopOpacity: 0.28 }} />
              <stop offset="1" style={{ stopColor: "var(--signal)", stopOpacity: 0.02 }} />
            </linearGradient>
            <linearGradient
              id={`${id}-line`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1="0"
              y2={TREND_HEIGHT}
            >
              {stopsOf(visible, offset).map((stop) => (
                <stop key={stop.key} offset={stop.offset} style={{ stopColor: stop.color }} />
              ))}
            </linearGradient>
          </defs>
          {visible.map((limit) => (
            <line
              key={limit.value}
              x1="0"
              x2={TREND_WIDTH}
              y1={yOf(limit.value, range)}
              y2={yOf(limit.value, range)}
              className={cn(LINE[limit.tone], "opacity-60")}
              strokeDasharray="4 5"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <line
            x1="0"
            x2={TREND_WIDTH}
            y1={TREND_HEIGHT}
            y2={TREND_HEIGHT}
            className="stroke-line-loud"
            vectorEffect="non-scaling-stroke"
          />
          <motion.path
            d={trendArea(values, range)}
            fill={`url(#${id}-fill)`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, ease: EASE }}
          />
          <motion.path
            d={trendLine(values, range)}
            fill="none"
            stroke={visible.length > 0 ? `url(#${id}-line)` : undefined}
            className={visible.length > 0 ? undefined : "stroke-signal-ink"}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, ease: EASE }}
          />
        </svg>
        {last !== null && (
          <span
            className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal-ink ring-2 ring-background"
            style={{ left: "100%", top: `${(last.y / TREND_HEIGHT) * 100}%` }}
            aria-hidden="true"
          />
        )}
      </div>
      <span className="text-right">{unit}</span>
      <div className="flex justify-between gap-4">
        <span>{from}</span>
        <span>{to}</span>
      </div>
    </div>
  )
}
