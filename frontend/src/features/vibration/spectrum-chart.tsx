"use client"

import { motion } from "motion/react"
import { useId } from "react"
import { formatNumber, useT } from "@/lib/i18n"
import { CHART_HEIGHT, CHART_WIDTH } from "./chart-path"

const EASE = [0.22, 1, 0.36, 1] as const
const MARK_ROOM = 0.1

export interface GradientStop {
  readonly value: number
  readonly color: string
}

export interface Mark {
  readonly value: number
  readonly label: string
}

export interface SpectrumChartProps {
  readonly frequency: readonly number[]
  readonly amplitude: readonly number[]
  readonly range: readonly [number, number]
  readonly top: number
  readonly stops: readonly GradientStop[]
  readonly marks: readonly Mark[]
  readonly format: (value: number) => string
  readonly label: string
}

function yOf(value: number, top: number): number {
  return CHART_HEIGHT - (Math.min(Math.max(value, 0), top) / top) * CHART_HEIGHT
}

function paths(props: SpectrumChartProps): { line: string; area: string } {
  const [low, high] = props.range
  const span = Math.max(high - low, 1e-9)
  const points = props.frequency.map((f, index) => {
    const x = ((f - low) / span) * CHART_WIDTH
    const y = yOf(props.amplitude[index] ?? 0, props.top)
    return `${x.toFixed(1)} ${y.toFixed(1)}`
  })
  if (points.length === 0) return { line: "", area: "" }
  const line = `M${points.join(" L")}`
  const first = props.frequency[0] ?? low
  const last = props.frequency[props.frequency.length - 1] ?? high
  const left = (((first - low) / span) * CHART_WIDTH).toFixed(1)
  const right = (((last - low) / span) * CHART_WIDTH).toFixed(1)
  return { line, area: `${line} L${right} ${CHART_HEIGHT} L${left} ${CHART_HEIGHT} Z` }
}

export function SpectrumChart(props: SpectrumChartProps) {
  const { t, locale } = useT()
  const gradient = useId()
  const { line, area } = paths(props)
  const first = props.stops[0]
  const last = props.stops[props.stops.length - 1]
  const span = Math.max((last?.value ?? 1) - (first?.value ?? 0), 1e-9)
  const marks = props.marks.filter(
    (mark) => mark.value > 0 && mark.value / props.top <= 1 - MARK_ROOM,
  )
  const hertz = (value: number) => t("vibration.hz", { value: formatNumber(locale, value, 0) })
  return (
    <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs text-muted-foreground tabular-nums">
      <div className="relative text-right">
        <span className="absolute top-0 right-0 -translate-y-1/2 whitespace-nowrap">
          {props.format(props.top)}
        </span>
        {marks
          .filter((mark) => mark.value / props.top >= MARK_ROOM)
          .map((mark) => (
            <span
              key={mark.label}
              className="absolute right-0 translate-y-1/2 whitespace-nowrap"
              style={{ bottom: `${(mark.value / props.top) * 100}%` }}
            >
              {mark.label}
            </span>
          ))}
        <span className="absolute right-0 bottom-0 translate-y-1/2">
          {formatNumber(locale, 0, 0)}
        </span>
      </div>
      <div className="relative h-52">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          role="img"
          aria-label={props.label}
        >
          <defs>
            <linearGradient
              id={gradient}
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={CHART_HEIGHT - ((first?.value ?? 0) / props.top) * CHART_HEIGHT}
              y2={CHART_HEIGHT - ((last?.value ?? props.top) / props.top) * CHART_HEIGHT}
            >
              {props.stops.map((stop) => (
                <stop
                  key={stop.value}
                  offset={(stop.value - (first?.value ?? 0)) / span}
                  style={{ stopColor: stop.color }}
                />
              ))}
            </linearGradient>
          </defs>
          {marks.map((mark) => (
            <line
              key={mark.label}
              x1="0"
              x2={CHART_WIDTH}
              y1={yOf(mark.value, props.top)}
              y2={yOf(mark.value, props.top)}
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
            d={area}
            fill={`url(#${gradient})`}
            fillOpacity={0.35}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, ease: EASE }}
          />
          <motion.path
            d={line}
            fill="none"
            stroke={`url(#${gradient})`}
            strokeWidth={1.5}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.24, ease: EASE }}
          />
        </svg>
      </div>
      <span />
      <div className="flex items-center justify-between gap-4">
        <span>{hertz(props.range[0])}</span>
        <span>{hertz(props.range[1])}</span>
      </div>
    </div>
  )
}
