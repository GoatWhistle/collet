"use client"

import { type Limit, TrendChart } from "@/components/charts/trend-chart"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { useReadings } from "@/lib/api"
import { formatDate, formatNumber, type MessageKey, useT } from "@/lib/i18n"
import type { Reading } from "./report"

const WEEK_MS = 7 * 24 * 3600 * 1000

const VIBRATION_LIMITS: readonly Limit[] = [
  { value: 2.8, tone: "warning" },
  { value: 7.1, tone: "danger" },
]

interface Series {
  readonly key: "vibration" | "temperature" | "spindle"
  readonly pick: (reading: Reading) => number
  readonly digits: number
  readonly fromZero: boolean
  readonly limits?: readonly Limit[]
}

const SERIES: readonly Series[] = [
  {
    key: "vibration",
    pick: (reading) => reading.vibration_rms_mm_s,
    digits: 2,
    fromZero: true,
    limits: VIBRATION_LIMITS,
  },
  { key: "temperature", pick: (reading) => reading.spindle_temp_c, digits: 1, fromZero: false },
  { key: "spindle", pick: (reading) => reading.spindle_load_pct, digits: 0, fromZero: true },
]

export interface ReadingsPanelProps {
  readonly machineId: string
  readonly until: string
  readonly load: number | null
}

export function ReadingsPanel({ machineId, until, load }: ReadingsPanelProps) {
  const { t, locale } = useT()
  const readings = useReadings(machineId)
  const end = new Date(until).getTime()
  const week = (readings.data?.readings ?? [])
    .filter((reading) => {
      const at = new Date(reading.taken_at).getTime()
      return at <= end && at > end - WEEK_MS
    })
    .sort((a, b) => a.taken_at.localeCompare(b.taken_at))
  const latest = week[week.length - 1]
  const unit = (key: string) => t(`risks.readings.units.${key}` as MessageKey)
  const tiles = [
    ...(load === null ? [] : [{ key: "load", value: load, digits: 0 }]),
    ...SERIES.flatMap((series) =>
      latest === undefined
        ? []
        : [{ key: series.key, value: series.pick(latest), digits: series.digits }],
    ),
  ]
  return (
    <section className="grid gap-5">
      {tiles.length > 0 && (
        <dl className="grid grid-cols-2 gap-2">
          {tiles.map((tile) => (
            <div key={tile.key} className="well grid gap-0.5 rounded-lg px-3 py-2.5">
              <dt className="text-xs text-muted-foreground">
                {t(`risks.readings.${tile.key}` as MessageKey)}
              </dt>
              <dd className="text-lg font-medium tabular-nums">
                {formatNumber(locale, tile.value, tile.digits)}
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  {unit(tile.key)}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {readings.isPending && (
        <div className="grid gap-3">
          {SERIES.map((series) => (
            <Skeleton key={series.key} className="h-32 rounded-md" />
          ))}
        </div>
      )}
      {readings.isError && (
        <ErrorState compact error={readings.error} onRetry={() => void readings.refetch()} />
      )}
      {readings.isSuccess && week.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("risks.readings.empty")}</p>
      )}
      {week.length > 1 &&
        SERIES.map((series) => (
          <figure key={series.key} className="grid gap-2">
            <figcaption className="text-xs text-muted-foreground">
              {t(`risks.readings.${series.key}` as MessageKey)}
            </figcaption>
            <TrendChart
              label={t(`risks.readings.${series.key}` as MessageKey)}
              values={week.map(series.pick)}
              from={formatDate(locale, week[0]?.taken_at ?? until)}
              to={formatDate(locale, until)}
              digits={series.digits}
              unit={unit(series.key)}
              fromZero={series.fromZero}
              limits={series.limits}
            />
          </figure>
        ))}
    </section>
  )
}
