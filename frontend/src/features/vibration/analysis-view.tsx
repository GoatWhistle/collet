"use client"

import { GaugeIcon, TriangleAlertIcon } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatNumber, type MessageKey, useT } from "@/lib/i18n"
import { type Analysis, type Channel, isFaulty, isRevMark, worstChannel } from "./analysis"
import { EnvelopeSpectrum, VelocitySpectrum } from "./spectrum-views"
import { ZoneChart } from "./zone-chart"

type View = "time" | "spectrum" | "envelope"

const VIEWS: readonly { readonly id: View; readonly label: MessageKey }[] = [
  { id: "time", label: "vibration.views.time" },
  { id: "spectrum", label: "vibration.views.spectrum" },
  { id: "envelope", label: "vibration.views.envelope" },
]

export function AnalysisView({ analysis }: { readonly analysis: Analysis }) {
  const { t } = useT()
  const channels = analysis.channels
  const [picked, setPicked] = useState<string>(() =>
    String((worstChannel(channels) ?? channels[0])?.index ?? 0),
  )
  const params = useSearchParams()
  const [view, setView] = useState<View>(
    () => VIEWS.find((item) => item.id === params.get("view"))?.id ?? "time",
  )
  const active = channels.find((channel) => String(channel.index) === picked) ?? channels[0]
  if (active === undefined) return null
  const measured = !isRevMark(active) && !isFaulty(active)
  return (
    <div className="grid gap-5">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        {channels.length > 1 ? (
          <Tabs value={picked} onValueChange={setPicked}>
            <TabsList>
              {channels.map((channel) => (
                <TabsTrigger key={channel.index} value={String(channel.index)}>
                  {t("vibration.channel", { number: channel.index + 1 })}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        ) : (
          <span />
        )}
        {measured && (
          <Tabs value={view} onValueChange={(next) => setView(next as View)}>
            <TabsList>
              {VIEWS.map((item) => (
                <TabsTrigger key={item.id} value={item.id}>
                  {t(item.label)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
      </div>
      {measured ? (
        <Tabs value={view}>
          <TabsContent value="time">
            <ZoneChart
              trace={{
                values: active.points.map((point) => point.rms_mm_s),
                duration: analysis.duration_s,
              }}
              zone={active.zone ?? ""}
            />
          </TabsContent>
          <TabsContent value="spectrum">
            {active.spectrum != null && (
              <VelocitySpectrum spectrum={active.spectrum} band={analysis.band_hz} />
            )}
          </TabsContent>
          <TabsContent value="envelope">
            {active.envelope != null ? (
              <EnvelopeSpectrum envelope={active.envelope} />
            ) : (
              <p className="text-sm text-muted-foreground">{t("vibration.envelope.slow")}</p>
            )}
          </TabsContent>
        </Tabs>
      ) : (
        <ChannelNotice channel={active} />
      )}
    </div>
  )
}

function ChannelNotice({ channel }: { readonly channel: Channel }) {
  const { t, locale } = useT()
  if (isRevMark(channel))
    return (
      <p className="flex items-center gap-2 text-sm">
        <GaugeIcon className="size-4 shrink-0 text-signal-ink" aria-hidden="true" />
        {t("vibration.revMark.notice", { value: formatNumber(locale, channel.rpm ?? 0, 0) })}
      </p>
    )
  return (
    <p className="flex items-center gap-2 text-sm">
      <TriangleAlertIcon className="size-4 shrink-0 text-warning" aria-hidden="true" />
      {t("vibration.fault.implausible_level", {
        value: formatNumber(locale, channel.rms_mm_s ?? 0, 0),
      })}
    </p>
  )
}
