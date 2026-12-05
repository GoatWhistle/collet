"use client"

import { motion } from "motion/react"
import { formatNumber, type MessageKey, useT } from "@/lib/i18n"
import { dictionaries } from "@/lib/i18n/resources"
import { cn } from "@/lib/utils"
import { TONE_BG } from "./level"
import type { Tone } from "./machines"

const DRIVER_NAMES = dictionaries.en.risks.drivers.names

const EASE_OUT = [0.22, 1, 0.36, 1] as const

export interface DriverBarsProps {
  readonly drivers: readonly (readonly (string | number)[])[]
  readonly tone: Tone
}

export function DriverBars({ drivers, tone }: DriverBarsProps) {
  const { t, locale } = useT()
  const rows = drivers.map(([name, weight]) => [String(name), Number(weight)] as const)
  const top = Math.max(...rows.map(([, weight]) => Math.abs(weight)), Number.EPSILON)
  return (
    <section className="space-y-4">
      <div className="space-y-0.5">
        <h3 className="eyebrow">{t("risks.drivers.title")}</h3>
        <p className="text-xs text-muted-foreground">{t("risks.drivers.hint")}</p>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("risks.drivers.empty")}</p>
      ) : (
        <ul className="space-y-3.5">
          {rows.map(([name, weight], index) => (
            <li key={name} className="space-y-1.5">
              <p className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  {name in DRIVER_NAMES ? t(`risks.drivers.names.${name}` as MessageKey) : name}
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {weight > 0 ? "+" : ""}
                  {formatNumber(locale, weight, 3)}
                </span>
              </p>
              <div className="h-1.5 overflow-hidden rounded-full bg-sunken inset-shadow-groove">
                <motion.div
                  className={cn("h-full rounded-full opacity-80", TONE_BG[tone])}
                  initial={{ width: 0 }}
                  animate={{ width: `${(Math.abs(weight) / top) * 100}%` }}
                  transition={{ duration: 0.3, ease: EASE_OUT, delay: index * 0.06 }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
