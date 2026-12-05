"use client"

import { motion } from "motion/react"
import { useMemo } from "react"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const WIDTH = 600
const HEIGHT = 160
const EASE = [0.22, 1, 0.36, 1] as const

export interface Line {
  readonly label: string
  readonly values: readonly number[]
  readonly className: string
  readonly dashed?: boolean
}

export interface Mark {
  readonly value: number
  readonly label: string
}

function scale(lines: readonly Line[], marks: readonly Mark[]): number {
  const top = Math.max(0, ...lines.flatMap((line) => line.values))
  const visible = marks.filter((mark) => mark.value <= top * 1.6)
  return Math.max(top, ...visible.map((mark) => mark.value)) * 1.08 || 1
}

function pathOf(values: readonly number[], max: number): string {
  return values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * WIDTH
      const y = HEIGHT - (value / max) * HEIGHT
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(" ")
}

export function SeriesChart({
  title,
  unit,
  lines,
  marks = [],
  duration,
  label,
  fixedMax,
}: {
  readonly title: string
  readonly unit: string
  readonly lines: readonly Line[]
  readonly marks?: readonly Mark[]
  readonly duration: number
  readonly label: string
  readonly fixedMax?: number
}) {
  const { t, locale } = useT()
  const max = useMemo(() => fixedMax ?? scale(lines, marks), [fixedMax, lines, marks])
  const shown = marks.filter(
    (mark, index) => mark.value < max && mark.value - (marks[index - 1]?.value ?? 0) >= max * 0.08,
  )
  return (
    <figure className="grid gap-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <span className="font-medium">{title}</span>
        <span className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
          {lines.map((line) => (
            <span key={line.label} className="inline-flex items-center gap-2">
              <svg className="h-2 w-5" viewBox="0 0 20 8" aria-hidden="true">
                <line
                  x1="0"
                  y1="4"
                  x2="20"
                  y2="4"
                  className={line.className}
                  strokeWidth="2"
                  strokeDasharray={line.dashed ? "4 3" : undefined}
                />
              </svg>
              {line.label}
            </span>
          ))}
        </span>
      </figcaption>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
        <div className="relative w-12 text-right text-xs text-muted-foreground tabular-nums">
          <span className="absolute top-0 right-0 -translate-y-1/2">
            {formatNumber(locale, max, 1)}
          </span>
          <span className="absolute right-0 bottom-0 translate-y-1/2">
            {formatNumber(locale, 0, 0)}
          </span>
        </div>
        <div className="relative h-40 rounded-md border border-line bg-sunken/50">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            role="img"
            aria-label={label}
          >
            {shown.map((mark) => (
              <line
                key={mark.label}
                x1="0"
                x2={WIDTH}
                y1={HEIGHT - (mark.value / max) * HEIGHT}
                y2={HEIGHT - (mark.value / max) * HEIGHT}
                className="stroke-line-loud"
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {lines.map((line, index) => (
              <motion.path
                key={line.label}
                d={pathOf(line.values, max)}
                fill="none"
                className={cn(line.className)}
                strokeWidth={1.5}
                strokeDasharray={line.dashed ? "4 3" : undefined}
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.24, delay: index * 0.08, ease: EASE }}
              />
            ))}
          </svg>
          {shown.map((mark) => (
            <span
              key={mark.label}
              className={cn(
                "absolute right-2 rounded-xs bg-surface-1/85 px-1 text-xs text-muted-foreground tabular-nums",
                mark.value / max > 0.85 ? "translate-y-1" : "-translate-y-full",
              )}
              style={{ top: `${100 - (mark.value / max) * 100}%` }}
            >
              {mark.label}
            </span>
          ))}
        </div>
        <span />
        <div className="flex justify-between pt-1 text-xs text-muted-foreground tabular-nums">
          <span>{t("vibration.seconds", { value: formatNumber(locale, 0, 0) })}</span>
          <span>{unit}</span>
          <span>{t("vibration.seconds", { value: formatNumber(locale, duration, 1) })}</span>
        </div>
      </div>
    </figure>
  )
}
