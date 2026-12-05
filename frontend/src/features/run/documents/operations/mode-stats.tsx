"use client"

import { GaugeIcon } from "lucide-react"
import { formatNumber, useT } from "@/lib/i18n"
import type { CuttingMode } from "../report"

interface Value {
  readonly symbol: string
  readonly text: string
  readonly range: readonly number[] | null
}

export function ModeStats({ mode }: { readonly mode: CuttingMode }) {
  const { t, locale } = useT()
  const mm = t("common.units.mm")
  const values: Value[] = [
    {
      symbol: t("documents.operations.rpm"),
      text: `${formatNumber(locale, mode.rpm)} ${t("common.units.rpm")}`,
      range: mode.rpm_range,
    },
    {
      symbol: t("documents.operations.feed"),
      text: `${formatNumber(locale, mode.feed)} ${t("common.units.feed")}`,
      range: mode.feed_range,
    },
  ]
  if (mode.depth !== null)
    values.push({
      symbol: t("documents.operations.depth"),
      text: `${formatNumber(locale, mode.depth, 2)} ${mm}`,
      range: mode.depth_range,
    })
  const rangeOf = (range: readonly number[] | null) =>
    range === null || range.length !== 2
      ? undefined
      : t("documents.operations.range", {
          from: formatNumber(locale, range[0] ?? 0, 2),
          to: formatNumber(locale, range[1] ?? 0, 2),
        })
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {values.map((value) => (
        <span
          key={value.symbol}
          title={rangeOf(value.range)}
          className="rounded-md bg-surface-2 px-2 py-0.5 whitespace-nowrap inset-shadow-bevel"
        >
          <span className="mr-1.5 text-muted-foreground">{value.symbol}</span>
          <span className="tabular-nums">{value.text}</span>
        </span>
      ))}
      {mode.passes > 1 && (
        <span className="rounded-md bg-surface-2 px-2 py-0.5 whitespace-nowrap inset-shadow-bevel">
          {t("documents.operations.passes", { count: mode.passes })}
        </span>
      )}
      {mode.limited_by_machine && (
        <span className="inline-flex items-center gap-1 text-warning">
          <GaugeIcon className="size-3.5" aria-hidden="true" />
          {t("documents.operations.limited")}
        </span>
      )}
    </span>
  )
}
