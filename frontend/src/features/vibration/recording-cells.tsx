"use client"

import { CircleCheckIcon, OctagonAlertIcon, TriangleAlertIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { Summary } from "./analysis"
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

export function OutlierCell({ summary }: { readonly summary: Summary | null }) {
  const { t, locale } = useT()
  const outliers = summary?.outliers
  if (summary === null) return <Skeleton className="h-2 w-full" />
  if (outliers === null || outliers === undefined) return <span />
  const total = outliers.c + outliers.d
  const Icon =
    outliers.d > 0 ? OctagonAlertIcon : outliers.c > 0 ? TriangleAlertIcon : CircleCheckIcon
  const tone = outliers.d > 0 ? "text-danger" : outliers.c > 0 ? "text-warning" : "text-success"
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span
        className="relative flex h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-sunken"
        aria-hidden="true"
      >
        <span className="h-full bg-warning" style={{ width: `${outliers.c * 100}%` }} />
        <span className="h-full bg-danger" style={{ width: `${outliers.d * 100}%` }} />
      </span>
      <span
        className={cn(
          "flex w-20 shrink-0 items-center justify-end gap-1.5 tabular-nums",
          total > 0 ? "font-medium" : "text-muted-foreground",
        )}
      >
        <Icon className={cn("size-3.5 shrink-0", tone)} aria-hidden="true" />
        {total > 0
          ? t("vibration.percent", {
              value: formatNumber(locale, total * 100, total < 0.01 ? 1 : 0),
            })
          : t("vibration.outliers.none")}
      </span>
    </span>
  )
}
