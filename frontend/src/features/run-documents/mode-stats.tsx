"use client"

import { GaugeIcon } from "lucide-react"
import { formatNumber, useT } from "@/lib/i18n"
import type { CuttingMode } from "./report"

interface StatProps {
  readonly symbol: string
  readonly value: string
  readonly unit: string
  readonly range: readonly number[] | null
}

function Stat({ symbol, value, unit, range }: StatProps) {
  const { t, locale } = useT()
  return (
    <div className="rounded-xl bg-muted/40 px-3.5 py-3">
      <p className="font-mono text-xs text-muted-foreground">{symbol}</p>
      <p className="mt-1 text-lg font-medium tabular-nums">
        {value}
        {unit !== "" && <span className="ml-1 text-xs text-muted-foreground">{unit}</span>}
      </p>
      {range !== null && range.length === 2 && (
        <p className="text-[0.7rem] text-muted-foreground/80 tabular-nums">
          {t("documents.operations.range", {
            from: formatNumber(locale, range[0] ?? 0, 2),
            to: formatNumber(locale, range[1] ?? 0, 2),
          })}
        </p>
      )}
    </div>
  )
}

export function ModeStats({ mode }: { readonly mode: CuttingMode }) {
  const { t, locale } = useT()
  return (
    <div className="space-y-2">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>{t("documents.operations.mode")}</span>
        <span className="font-mono">{mode.mode_id}</span>
        {mode.limited_by_machine && (
          <span className="inline-flex items-center gap-1 text-warning">
            <GaugeIcon className="size-3.5" aria-hidden="true" />
            {t("documents.operations.limited")}
          </span>
        )}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat
          symbol={t("documents.operations.rpm")}
          value={formatNumber(locale, mode.rpm)}
          unit={t("common.units.rpm")}
          range={mode.rpm_range}
        />
        <Stat
          symbol={t("documents.operations.feed")}
          value={formatNumber(locale, mode.feed)}
          unit={t("common.units.feed")}
          range={mode.feed_range}
        />
        <Stat
          symbol={t("documents.operations.depth")}
          value={mode.depth === null ? "–" : formatNumber(locale, mode.depth, 2)}
          unit={mode.depth === null ? "" : t("common.units.mm")}
          range={mode.depth_range}
        />
        <Stat
          symbol={t("documents.operations.passes")}
          value={formatNumber(locale, mode.passes)}
          unit=""
          range={null}
        />
      </div>
    </div>
  )
}
