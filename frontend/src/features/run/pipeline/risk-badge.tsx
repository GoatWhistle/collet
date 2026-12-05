"use client"

import { CircleCheckIcon, CircleDashedIcon, TriangleAlertIcon } from "lucide-react"
import type { RunReport } from "@/lib/api"
import { formatPercent, type MessageKey, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Risk = RunReport["forecast"]["risks"][number]

const STYLE: Record<string, { icon: typeof CircleCheckIcon; color: string; key: MessageKey }> = {
  low: { icon: CircleCheckIcon, color: "text-success", key: "run.level.low" },
  medium: { icon: TriangleAlertIcon, color: "text-warning", key: "run.level.medium" },
  high: { icon: TriangleAlertIcon, color: "text-danger", key: "run.level.high" },
}

export function RiskBadge({ risk }: { readonly risk: Risk | null }) {
  const { t, locale } = useT()
  const style = risk === null ? undefined : STYLE[risk.level]
  if (risk === null || style === undefined)
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
        <CircleDashedIcon className="size-4" aria-hidden="true" />
        {t("run.step.noRisk")}
      </span>
    )
  const Icon = style.icon
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", style.color)}>
      <Icon className="size-4" aria-hidden="true" />
      {t(style.key)}
      <span className="text-muted-foreground tabular-nums">
        {formatPercent(locale, risk.probability)}
      </span>
    </span>
  )
}
