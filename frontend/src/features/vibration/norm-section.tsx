"use client"

import { CircleCheckIcon, TriangleAlertIcon } from "lucide-react"
import type { Schemas } from "@/lib/api"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { SeriesChart } from "./series-chart"

type Channel = Schemas["VibrationChannelSchema"]

const WARN_FACTOR = 3

export function NormSection({
  channel,
  duration,
}: {
  readonly channel: Channel
  readonly duration: number
}) {
  const { t, locale } = useT()
  const norm = channel.norm
  if (norm === null || norm === undefined)
    return <p className="text-sm text-muted-foreground">{t("vibration.norm.short")}</p>
  const percent = (value: number) => formatNumber(locale, value * 100, 1)
  const raised = norm.alarm_share > norm.expected_alarm_share * WARN_FACTOR
  const Icon = raised ? TriangleAlertIcon : CircleCheckIcon
  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h4 className="font-medium">{t("vibration.norm.title")}</h4>
        <p className="text-sm text-pretty text-muted-foreground">
          {norm.reference === null || norm.reference === undefined
            ? t("vibration.norm.trainedSelf", {
                train: formatNumber(locale, norm.train_until_s, 1),
                calibration: formatNumber(locale, norm.calibration_until_s, 1),
              })
            : t("vibration.norm.trainedOn", { name: norm.reference })}
        </p>
      </div>
      <p className={cn("flex items-start gap-2 text-sm", raised ? "text-warning" : "text-success")}>
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          {t(raised ? "vibration.norm.raised" : "vibration.norm.steady", {
            share: percent(norm.alarm_share),
            expected: percent(norm.expected_alarm_share),
          })}
        </span>
      </p>
      <SeriesChart
        title={t("vibration.norm.chart")}
        unit={t("vibration.norm.unit")}
        duration={duration}
        label={t("vibration.norm.chartLabel")}
        marks={[{ value: norm.alarm_level, label: t("vibration.norm.threshold") }]}
        fixedMax={1}
        lines={[
          {
            label: t("vibration.norm.line"),
            values: channel.points.map((p) => p.anomaly ?? 0),
            className: "stroke-signal-ink",
          },
        ]}
      />
    </div>
  )
}
