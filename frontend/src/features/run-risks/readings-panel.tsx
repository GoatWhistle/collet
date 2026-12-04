"use client"

import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { useReadings } from "@/lib/api"
import { formatNumber, type MessageKey, useT } from "@/lib/i18n"
import type { Reading } from "./report"
import { Sparkline } from "./sparkline"

const WEEK_MS = 7 * 24 * 3600 * 1000

const SERIES: readonly {
  readonly key: "vibration" | "temperature" | "load"
  readonly pick: (reading: Reading) => number
  readonly digits: number
}[] = [
  { key: "vibration", pick: (reading) => reading.vibration_rms_mm_s, digits: 2 },
  { key: "temperature", pick: (reading) => reading.spindle_temp_c, digits: 1 },
  { key: "load", pick: (reading) => reading.spindle_load_pct, digits: 0 },
]

export interface ReadingsPanelProps {
  readonly machineId: string
  readonly until: string
}

export function ReadingsPanel({ machineId, until }: ReadingsPanelProps) {
  const { t, locale } = useT()
  const readings = useReadings(machineId)
  const end = new Date(until).getTime()
  const week = (readings.data?.readings ?? [])
    .filter((reading) => {
      const at = new Date(reading.taken_at).getTime()
      return at <= end && at > end - WEEK_MS
    })
    .sort((a, b) => a.taken_at.localeCompare(b.taken_at))
  return (
    <section className="space-y-4">
      <h3 className="text-sm font-medium">{t("risks.readings.title")}</h3>
      {readings.isPending && (
        <div className="grid gap-3 sm:grid-cols-3">
          {SERIES.map((series) => (
            <Skeleton key={series.key} className="h-28 rounded-xl" />
          ))}
        </div>
      )}
      {readings.isError && (
        <ErrorState compact error={readings.error} onRetry={() => void readings.refetch()} />
      )}
      {readings.isSuccess && week.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("risks.readings.empty")}</p>
      )}
      {week.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {SERIES.map((series) => {
            const values = week.map(series.pick)
            const last = values[values.length - 1] ?? 0
            const unit = t(`risks.readings.units.${series.key}` as MessageKey)
            return (
              <div key={series.key} className="space-y-2 rounded-xl bg-muted/30 p-3.5">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    {t(`risks.readings.${series.key}` as MessageKey)}
                  </span>
                  <span className="text-sm font-medium tabular-nums">
                    {formatNumber(locale, last, series.digits)}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>
                  </span>
                </p>
                <Sparkline values={values} className="h-12 w-full" />
                <p className="text-[0.7rem] text-muted-foreground tabular-nums">
                  {t("risks.readings.range", {
                    min: formatNumber(locale, Math.min(...values), series.digits),
                    max: formatNumber(locale, Math.max(...values), series.digits),
                  })}
                </p>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
