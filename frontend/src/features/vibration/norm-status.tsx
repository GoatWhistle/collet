"use client"

import { CircleCheckIcon, TriangleAlertIcon } from "lucide-react"
import { formatNumber, type MessageKey, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { isRaised, type Norm } from "./comparison"

export type NormMode = "reference" | "self"

const STATUS: Record<NormMode, { readonly steady: MessageKey; readonly raised: MessageKey }> = {
  reference: { steady: "vibration.norm.steady", raised: "vibration.norm.raised" },
  self: { steady: "vibration.norm.selfSteady", raised: "vibration.norm.selfRaised" },
}

export function NormStatus({
  norm,
  mode,
}: {
  readonly norm: Norm | null | undefined
  readonly mode: NormMode
}) {
  const { t, locale } = useT()
  if (norm === null || norm === undefined)
    return <p className="text-sm text-muted-foreground">{t("vibration.norm.short")}</p>
  const raised = isRaised(norm)
  const Icon = raised ? TriangleAlertIcon : CircleCheckIcon
  return (
    <p className="flex items-center gap-2 text-sm">
      <Icon
        className={cn("size-4 shrink-0", raised ? "text-danger" : "text-success")}
        aria-hidden="true"
      />
      {t(raised ? STATUS[mode].raised : STATUS[mode].steady, {
        share: formatNumber(locale, norm.alarm_share * 100, 1),
      })}
    </p>
  )
}
