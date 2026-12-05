"use client"

import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

function Minutes({ value, unit }: { readonly value: number; readonly unit: string }) {
  const { locale } = useT()
  return (
    <span className="whitespace-nowrap tabular-nums">
      {formatNumber(locale, value, 1)}
      <span className="ml-1 text-muted-foreground">{unit}</span>
    </span>
  )
}

export interface RouteTimesProps {
  readonly setup: number
  readonly piece: number
  readonly className?: string
}

export function RouteTimes({ setup, piece, className }: RouteTimesProps) {
  const { t } = useT()
  const unit = t("common.units.min")
  return (
    <>
      <span className={cn("hidden text-right @lg:block", className)}>
        <Minutes value={setup} unit={unit} />
      </span>
      <span className={cn("hidden text-right @lg:block", className)}>
        <Minutes value={piece} unit={unit} />
      </span>
      <span className={cn("col-start-2 flex flex-wrap gap-x-4 text-sm @lg:hidden", className)}>
        <span className="flex gap-2">
          <span className="text-muted-foreground">{t("documents.route.setup")}</span>
          <Minutes value={setup} unit={unit} />
        </span>
        <span className="flex gap-2">
          <span className="text-muted-foreground">{t("documents.route.piece")}</span>
          <Minutes value={piece} unit={unit} />
        </span>
      </span>
    </>
  )
}
