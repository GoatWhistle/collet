"use client"

import { CircleCheckIcon, OctagonAlertIcon, TriangleAlertIcon } from "lucide-react"
import type { Schemas } from "@/lib/api"
import { formatNumber, type MessageKey, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Channel = Schemas["VibrationChannelSchema"]

const ZONES: Record<string, { key: MessageKey; tone: string; Icon: typeof CircleCheckIcon }> = {
  A: { key: "vibration.zones.A", tone: "text-success", Icon: CircleCheckIcon },
  B: { key: "vibration.zones.B", tone: "text-success", Icon: CircleCheckIcon },
  C: { key: "vibration.zones.C", tone: "text-warning", Icon: TriangleAlertIcon },
  D: { key: "vibration.zones.D", tone: "text-danger", Icon: OctagonAlertIcon },
}

export function ChannelStats({ channel }: { readonly channel: Channel }) {
  const { t, locale } = useT()
  const zone = ZONES[channel.zone]
  const unit = t("vibration.units.mmS")
  const stats = [
    { label: t("vibration.rms"), value: `${formatNumber(locale, channel.rms_mm_s, 2)} ${unit}` },
    { label: t("vibration.peak"), value: `${formatNumber(locale, channel.peak_mm_s, 1)} ${unit}` },
    { label: t("vibration.crest"), value: formatNumber(locale, channel.crest, 1) },
  ]
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="well grid gap-1 rounded-lg p-3">
          <dt className="text-sm text-muted-foreground">{stat.label}</dt>
          <dd className="text-xl font-medium tabular-nums">{stat.value}</dd>
        </div>
      ))}
      {zone !== undefined && (
        <div className="well grid gap-1 rounded-lg p-3">
          <dt className="text-sm text-muted-foreground">{t("vibration.zone")}</dt>
          <dd className={cn("flex items-center gap-2 text-sm font-medium", zone.tone)}>
            <zone.Icon className="size-4 shrink-0" aria-hidden="true" />
            {t(zone.key)}
          </dd>
        </div>
      )}
    </dl>
  )
}
