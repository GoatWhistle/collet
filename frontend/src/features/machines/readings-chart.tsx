"use client"

import { motion } from "motion/react"
import { useMemo } from "react"
import type { Schemas } from "@/lib/api"
import { formatNumber, type MessageKey, useT } from "@/lib/i18n"

type Reading = Schemas["ReadingSchema"]

const WIDTH = 240
const HEIGHT = 44
const SAMPLES = 48

interface Series {
  readonly key: MessageKey
  readonly unit: MessageKey
  readonly pick: (reading: Reading) => number
  readonly digits: number
}

const SERIES: readonly Series[] = [
  {
    key: "machines.readings.vibration",
    unit: "machines.units.mmS",
    pick: (reading) => reading.vibration_rms_mm_s,
    digits: 2,
  },
  {
    key: "machines.readings.temperature",
    unit: "machines.units.celsius",
    pick: (reading) => reading.spindle_temp_c,
    digits: 1,
  },
]

function pathOf(values: readonly number[]): string {
  const low = Math.min(...values)
  const span = Math.max(...values) - low || 1
  return values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * WIDTH
      const y = HEIGHT - 3 - ((value - low) / span) * (HEIGHT - 6)
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(" ")
}

function Spark({
  series,
  readings,
  delay,
}: {
  readonly series: Series
  readonly readings: readonly Reading[]
  readonly delay: number
}) {
  const { t, locale } = useT()
  const values = useMemo(() => readings.map(series.pick), [readings, series])
  const last = values[values.length - 1] ?? 0
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{t(series.key)}</span>
        <span className="font-mono">
          {formatNumber(locale, last, series.digits)}{" "}
          <span className="text-muted-foreground">{t(series.unit)}</span>
        </span>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-11 w-full overflow-visible"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <motion.path
          d={pathOf(values)}
          fill="none"
          className="stroke-signal"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </div>
  )
}

export function ReadingsChart({ readings }: { readonly readings: readonly Reading[] }) {
  const { t } = useT()
  const recent = useMemo(
    () => [...readings].sort((a, b) => a.taken_at.localeCompare(b.taken_at)).slice(-SAMPLES),
    [readings],
  )
  if (recent.length < 2) return null
  return (
    <section className="grid gap-4">
      <h2 className="text-sm font-medium">{t("machines.readings.title")}</h2>
      {SERIES.map((series, index) => (
        <Spark key={series.key} series={series} readings={recent} delay={0.2 + index * 0.15} />
      ))}
    </section>
  )
}
