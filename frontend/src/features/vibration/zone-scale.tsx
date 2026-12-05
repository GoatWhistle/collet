"use client"

import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { ZoneMeta } from "./zones"

const LETTER_ROOM = 0.09
const TICK_ROOM = 0.12
const TICK_CEILING = 0.9

export interface ZoneBand {
  readonly meta: ZoneMeta
  readonly low: number
  readonly high: number
}

export function ZoneScale({
  bands,
  top,
}: {
  readonly bands: readonly ZoneBand[]
  readonly top: number
}) {
  const { t, locale } = useT()
  const ticks = bands
    .slice(1)
    .map((band) => band.low)
    .filter(
      (level, index, all) => level - (all[index - 1] ?? 0) >= TICK_ROOM && level <= TICK_CEILING,
    )
  return (
    <div className="relative text-right">
      <span className="absolute top-0 right-0 -translate-y-1/2 whitespace-nowrap">
        {t("vibration.value", { value: formatNumber(locale, top, 0) })}
      </span>
      {ticks.map((level) => (
        <span
          key={level}
          className="absolute right-0 translate-y-1/2"
          style={{ bottom: `${level * 100}%` }}
        >
          {formatNumber(locale, level * top, 1)}
        </span>
      ))}
      <span className="absolute right-0 bottom-0 translate-y-1/2">
        {formatNumber(locale, 0, 0)}
      </span>
    </div>
  )
}

export function ZoneLetters({
  bands,
  zone,
}: {
  readonly bands: readonly ZoneBand[]
  readonly zone: string
}) {
  return (
    <div className="relative" aria-hidden="true">
      {bands
        .filter(({ low, high }) => high - low >= LETTER_ROOM)
        .map(({ meta, low, high }) => (
          <span
            key={meta.name}
            className={cn(
              "absolute left-0 translate-y-1/2",
              meta.name === zone && cn("font-medium", meta.tone),
            )}
            style={{ bottom: `${((low + high) / 2) * 100}%` }}
          >
            {meta.name}
          </span>
        ))}
    </div>
  )
}
