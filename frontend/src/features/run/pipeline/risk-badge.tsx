"use client"

import type { RunReport } from "@/lib/api"
import { formatPercent, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Risk = RunReport["forecast"]["risks"][number]

const COLOR: Record<string, string> = {
  low: "text-muted-foreground",
  medium: "text-warning",
  high: "text-danger",
}

export function RiskBadge({ risk }: { readonly risk: Risk | null }) {
  const { t, locale } = useT()
  if (risk === null) return null
  return (
    <span className={cn("inline-flex items-center gap-1.5 tabular-nums", COLOR[risk.level])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {t("run.step.risk", {
        value: formatPercent(locale, risk.probability),
        hours: String(risk.horizon_h),
      })}
    </span>
  )
}
