"use client"

import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { Minutes } from "../chips"

export interface RouteTimesProps {
  readonly setup: number
  readonly piece: number
  readonly className?: string
}

export function RouteTimes({ setup, piece, className }: RouteTimesProps) {
  const { t, locale } = useT()
  const unit = t("common.units.min")
  return (
    <>
      <span className={cn("hidden text-right sm:block", className)}>
        <Minutes value={formatNumber(locale, setup, 1)} unit={unit} />
      </span>
      <span className={cn("hidden text-right sm:block", className)}>
        <Minutes value={formatNumber(locale, piece, 1)} unit={unit} />
      </span>
      <span className={cn("col-start-2 flex gap-4 text-sm sm:hidden", className)}>
        <span className="text-muted-foreground">{t("documents.route.setup")}</span>
        <Minutes value={formatNumber(locale, setup, 1)} unit={unit} />
        <span className="text-muted-foreground">{t("documents.route.piece")}</span>
        <Minutes value={formatNumber(locale, piece, 1)} unit={unit} />
      </span>
    </>
  )
}
