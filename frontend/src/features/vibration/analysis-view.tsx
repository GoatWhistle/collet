"use client"

import { motion } from "motion/react"
import type { Schemas } from "@/lib/api"
import { formatNumber, useT } from "@/lib/i18n"
import { ChannelStats } from "./channel-stats"
import { NormSection } from "./norm-section"
import { SeriesChart } from "./series-chart"

type Analysis = Omit<Schemas["VibrationAnalysisResponse"], "band_hz"> & {
  readonly band_hz: readonly number[]
}
type Channel = Schemas["VibrationChannelSchema"]

const ZONE_LIMITS = [1.1, 2.8, 7.1] as const

export function AnalysisView({ analysis }: { readonly analysis: Analysis }) {
  const { t, locale } = useT()
  const low = analysis.band_hz[0] ?? 0
  const high = analysis.band_hz[1] ?? 0
  return (
    <motion.div
      className="grid gap-8"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="grid gap-1">
        <h2 className="text-lg font-medium [overflow-wrap:anywhere]">{analysis.name}</h2>
        <p className="text-sm text-muted-foreground tabular-nums">
          {t("vibration.meta", {
            rate: formatNumber(locale, analysis.sample_rate_hz / 1000, 1),
            duration: formatNumber(locale, analysis.duration_s, 1),
            window: formatNumber(locale, analysis.window_s, 2),
            low: formatNumber(locale, low, 0),
            high: formatNumber(locale, high, 0),
          })}
        </p>
      </div>
      {analysis.channels.map((channel) => (
        <ChannelSection
          key={channel.index}
          channel={channel}
          duration={analysis.duration_s}
          many={analysis.channels.length > 1}
        />
      ))}
    </motion.div>
  )
}

function ChannelSection({
  channel,
  duration,
  many,
}: {
  readonly channel: Channel
  readonly duration: number
  readonly many: boolean
}) {
  const { t, locale } = useT()
  const unit = t("vibration.units.mmS")
  const marks = ZONE_LIMITS.map((value, index) => ({
    value,
    label: t("vibration.zoneLimit", {
      zone: ["A", "B", "C"][index] ?? "",
      value: formatNumber(locale, value, 1),
    }),
  }))
  return (
    <section className="panel grid gap-6 rounded-xl p-4 md:p-6">
      {many && <h3 className="eyebrow">{t("vibration.channel", { number: channel.index + 1 })}</h3>}
      <ChannelStats channel={channel} />
      <SeriesChart
        title={t("vibration.velocity")}
        unit={unit}
        duration={duration}
        label={t("vibration.velocityChart")}
        marks={marks}
        lines={[
          {
            label: t("vibration.peak"),
            values: channel.points.map((p) => p.peak_mm_s),
            className: "stroke-warning",
            dashed: true,
          },
          {
            label: t("vibration.rms"),
            values: channel.points.map((p) => p.rms_mm_s),
            className: "stroke-signal-ink",
          },
        ]}
      />
      <SeriesChart
        title={t("vibration.crest")}
        unit={t("vibration.units.ratio")}
        duration={duration}
        label={t("vibration.crestChart")}
        lines={[
          {
            label: t("vibration.crest"),
            values: channel.points.map((p) => p.crest),
            className: "stroke-foreground",
          },
        ]}
      />
      <NormSection channel={channel} duration={duration} />
    </section>
  )
}
