"use client"

import { TriangleAlertIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { Deviation, Summary } from "./comparison"
import { zoneOf } from "./zones"

export function ZoneCell({
  summary,
  failed,
}: {
  readonly summary: Summary | null
  readonly failed: boolean
}) {
  if (summary === null)
    return failed ? (
      <TriangleAlertIcon className="size-4 text-warning" aria-hidden="true" />
    ) : (
      <Skeleton className="h-5 w-10" />
    )
  if (summary.zone === null) return <FaultLabel />
  const zone = zoneOf(summary.zone)
  if (zone === undefined) return <span />
  return (
    <span className={cn("flex items-center gap-2 font-medium", zone.tone)}>
      <zone.Icon className="size-4 shrink-0" aria-hidden="true" />
      {zone.name}
    </span>
  )
}

function FaultLabel() {
  const { t } = useT()
  return (
    <span className="flex items-center gap-2 font-medium whitespace-nowrap text-warning">
      <TriangleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
      {t("vibration.fault.label")}
    </span>
  )
}

export function RmsCell({ summary }: { readonly summary: Summary | null }) {
  const { t, locale } = useT()
  if (summary === null || summary.rms === null) return <span />
  const rms = summary.rms
  return (
    <span className="whitespace-nowrap tabular-nums">
      {t("vibration.value", {
        value: formatNumber(locale, rms, rms >= 100 ? 0 : 1),
      })}
    </span>
  )
}

export function DeviationCell({ deviation }: { readonly deviation: Deviation }) {
  const { t, locale } = useT()
  if (deviation.kind === "reference")
    return <span className="text-sm text-muted-foreground">{t("vibration.isReference")}</span>
  if (deviation.kind === "pending") return <Skeleton className="h-2 w-full" />
  if (deviation.kind === "none") return <span />
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-sunken">
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-signal"
          style={{ width: `${Math.max(deviation.share * 100, 1)}%` }}
        />
      </span>
      <span
        className={cn(
          "flex w-16 shrink-0 items-center justify-end gap-1 tabular-nums",
          deviation.raised ? "font-medium" : "text-muted-foreground",
        )}
      >
        {deviation.raised && (
          <TriangleAlertIcon className="size-3.5 text-danger" aria-hidden="true" />
        )}
        {t("vibration.percent", { value: formatNumber(locale, deviation.share * 100, 0) })}
      </span>
    </span>
  )
}
