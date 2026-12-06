"use client"

import { motion } from "motion/react"
import { useState } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { CatalogMachine, CatalogOperation } from "@/lib/api"
import { formatNumber, formatSize, type MessageKey, useT } from "@/lib/i18n"

interface Fact {
  readonly key: MessageKey
  readonly value: string
  readonly unit: MessageKey | null
}

function factsOf(machine: CatalogMachine, locale: "ru" | "en"): Fact[] {
  const facts: Fact[] = [
    {
      key: "machines.facts.envelope",
      value: formatSize(locale, machine.capacity_mm),
      unit: "common.units.mm",
    },
  ]
  if (machine.tool_slots > 0)
    facts.push({
      key: "machines.facts.slots",
      value: formatNumber(locale, machine.tool_slots),
      unit: null,
    })
  if (machine.max_spindle_rpm !== null)
    facts.push({
      key: "machines.facts.rpm",
      value: formatNumber(locale, machine.max_spindle_rpm),
      unit: "common.units.rpm",
    })
  if (machine.positioning_limit_mm !== null)
    facts.push({
      key: "machines.facts.positioning",
      value: formatNumber(locale, machine.positioning_limit_mm, 3),
      unit: "common.units.mm",
    })
  return facts
}

const ITEM = {
  hidden: { opacity: 0, y: 8 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const } },
}

export function MachineFacts({ machine }: { readonly machine: CatalogMachine }) {
  const { t, locale } = useT()
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
      {factsOf(machine, locale).map((fact, index) => (
        <motion.div
          key={fact.key}
          variants={ITEM}
          className={index === 0 ? "col-span-2 grid gap-1" : "grid gap-1"}
        >
          <dt className="eyebrow">{t(fact.key)}</dt>
          <dd className="text-2xl tracking-tight">
            {fact.value}
            {fact.unit !== null && (
              <span className="ml-1.5 text-sm text-muted-foreground">{t(fact.unit)}</span>
            )}
          </dd>
        </motion.div>
      ))}
    </dl>
  )
}

export function OperationChips({
  ids,
  operations,
}: {
  readonly ids: readonly string[]
  readonly operations: readonly CatalogOperation[]
}) {
  const { t } = useT()
  const [shown, setShown] = useState<string | null>(null)
  const sorted = [...ids].sort()
  const follow = (id: string) => (open: boolean) =>
    setShown((current) => {
      if (open) return id
      return current === id ? null : current
    })
  return (
    <motion.section variants={ITEM} className="grid gap-3">
      <h2 className="eyebrow">{t("machines.operations")}</h2>
      <ul className="flex flex-wrap gap-1.5">
        {sorted.map((id) => {
          const name = operations.find((operation) => operation.operation_id === id)?.name
          return (
            <li key={id}>
              <Tooltip open={shown === id} onOpenChange={follow(id)}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.preventDefault()
                      setShown(id)
                    }}
                    className="inline-flex h-7 items-center rounded-sm touch:h-11 touch:px-3 touch:text-sm border border-line-strong bg-surface-2 px-2 text-xs inset-shadow-bevel transition-colors duration-(--duration-fast) hover:border-line-loud outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {id}
                  </button>
                </TooltipTrigger>
                {name !== undefined && <TooltipContent>{name}</TooltipContent>}
              </Tooltip>
            </li>
          )
        })}
      </ul>
    </motion.section>
  )
}

export { ITEM as FACT_ITEM }
