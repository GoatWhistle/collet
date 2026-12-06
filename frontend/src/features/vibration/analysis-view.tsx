"use client"

import { TriangleAlertIcon } from "lucide-react"
import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatNumber, type MessageKey, useT } from "@/lib/i18n"
import { type Analysis, type Channel, isFaulty, type RowKind, zoneRank } from "./comparison"
import { NormStatus } from "./norm-status"
import { type Trace, ZoneChart } from "./zone-chart"

const FLAG_LABEL: Record<RowKind, MessageKey | null> = {
  reference: null,
  peer: "vibration.legend.flagged",
  self: "vibration.legend.flaggedSelf",
}

function traceOf(channel: Channel, duration: number): Trace {
  return {
    values: channel.points.map((point) => point.rms_mm_s),
    flags: channel.points.map((point) => point.alarm),
    duration,
  }
}

function weight(channel: Channel): number {
  if (isFaulty(channel)) return -1
  return (channel.norm?.alarm_share ?? 0) * 10 + zoneRank(channel.zone)
}

function worstOf(channels: readonly Channel[]): number {
  const worst = channels.reduce<Channel | undefined>(
    (best, channel) => (best === undefined || weight(channel) > weight(best) ? channel : best),
    undefined,
  )
  return worst?.index ?? 0
}

export function AnalysisView({
  analysis,
  kind,
}: {
  readonly analysis: Analysis
  readonly kind: RowKind
}) {
  const { t } = useT()
  const [picked, setPicked] = useState<string>(() => String(worstOf(analysis.channels)))
  const channels = analysis.channels
  const active = channels.find((channel) => String(channel.index) === picked) ?? channels[0]
  if (active === undefined) return null
  const chart = (channel: Channel) => (
    <ZoneChart
      trace={traceOf(channel, analysis.duration_s)}
      zone={channel.zone ?? ""}
      flagLabel={FLAG_LABEL[kind]}
    />
  )
  const status = isFaulty(active) ? (
    <FaultNotice channel={active} />
  ) : kind === "reference" ? (
    <span />
  ) : (
    <NormStatus norm={active.norm} mode={kind === "peer" ? "reference" : "self"} />
  )
  if (channels.length < 2)
    return (
      <div className="grid gap-4">
        {status}
        {chart(active)}
      </div>
    )
  return (
    <Tabs value={picked} onValueChange={setPicked} className="grid gap-4">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        {status}
        <TabsList>
          {channels.map((channel) => (
            <TabsTrigger key={channel.index} value={String(channel.index)}>
              {t("vibration.channel", { number: channel.index + 1 })}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {channels.map((channel) => (
        <TabsContent key={channel.index} value={String(channel.index)}>
          {chart(channel)}
        </TabsContent>
      ))}
    </Tabs>
  )
}

function FaultNotice({ channel }: { readonly channel: Channel }) {
  const { t, locale } = useT()
  const text =
    channel.fault === "adc_clipping"
      ? t("vibration.fault.adc_clipping", {
          share: formatNumber(locale, channel.clipped_share * 100, 1),
        })
      : t("vibration.fault.implausible_level", {
          value: formatNumber(locale, channel.rms_mm_s, 0),
        })
  return (
    <p className="flex items-center gap-2 text-sm">
      <TriangleAlertIcon className="size-4 shrink-0 text-warning" aria-hidden="true" />
      {text}
    </p>
  )
}
