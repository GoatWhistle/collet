"use client"

import { motion } from "motion/react"
import { formatNumber, formatSize, type MessageKey, useT } from "@/lib/i18n"
import type { Part } from "./part-types"

export const ITEM = {
  hidden: { opacity: 0, y: 8 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const } },
}

interface Fact {
  readonly key: MessageKey
  readonly value: string
  readonly unit?: MessageKey
  readonly wide?: boolean
  readonly mono?: boolean
}

export function PartFacts({ part }: { readonly part: Part }) {
  const { t, locale } = useT()
  const size: Fact[] =
    part.size_mm === null
      ? []
      : [
          {
            key: "parts.facts.size",
            value: formatSize(locale, part.size_mm),
            unit: "common.units.mm",
            wide: true,
            mono: true,
          },
        ]
  const facts: Fact[] = [
    ...size,
    ...(part.material === null
      ? []
      : [{ key: "parts.facts.material" as const, value: part.material, wide: true }]),
    { key: "parts.facts.elements", value: formatNumber(locale, part.element_count), mono: true },
    { key: "parts.facts.runs", value: formatNumber(locale, part.run_count), mono: true },
  ]
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
      {facts.map((fact) => (
        <motion.div
          key={fact.key}
          variants={ITEM}
          className={fact.wide === true ? "col-span-2 grid gap-1" : "grid gap-1"}
        >
          <dt className="text-xs text-muted-foreground">{t(fact.key)}</dt>
          <dd className={fact.mono === true ? "font-mono text-2xl tracking-tight" : "text-xl"}>
            {fact.value}
            {fact.unit !== undefined && (
              <span className="ml-1.5 text-sm text-muted-foreground">{t(fact.unit)}</span>
            )}
          </dd>
        </motion.div>
      ))}
    </dl>
  )
}
