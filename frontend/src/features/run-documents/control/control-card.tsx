"use client"

import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { rise } from "../motion"
import { QuietEmpty } from "../pending-documents"
import type { RunReport } from "../report"
import { ControlTable } from "./control-table"

function elementNames(report: RunReport): ReadonlyMap<string, string> {
  const names = new Map<string, string>()
  for (const row of report.requirements)
    if (!names.has(row.element_id) && row.feature_type !== "")
      names.set(row.element_id, row.feature_type)
  return names
}

export function ControlCard({ report }: { readonly report: RunReport }) {
  const { t } = useT()
  const card = report.control
  if (card === null) return <QuietEmpty text={t("documents.control.empty")} />
  const fixtures = [
    ...new Map(
      card.transitions.flatMap((item) => item.workholding).map((item) => [item.resource_id, item]),
    ).values(),
  ]
  return (
    <div className="space-y-6">
      <section className="grid gap-6 rounded-xl border border-line bg-surface-1 px-5 py-5 shadow-e1 sm:px-6 lg:grid-cols-2">
        <div className="space-y-2">
          <h3 className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-muted-foreground tabular-nums">{card.number}</span>
            <span className="text-title">{card.name}</span>
          </h3>
          <p className="text-sm text-muted-foreground">{card.machine_id}</p>
          <p className="pt-1 text-sm text-pretty">{card.setup}</p>
          {fixtures.map((item) => (
            <p key={item.resource_id} className="text-sm">
              <span className="mr-2 font-medium">{item.resource_id}</span>
              <span className="text-muted-foreground">{item.description}</span>
            </p>
          ))}
        </div>
        <ol className="space-y-3">
          {card.transitions.map((transition, index) => (
            <motion.li
              key={transition.transition_id}
              {...rise(index)}
              className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-x-3 text-sm"
            >
              <span className="flex size-7 items-center justify-center rounded-full border border-line-strong bg-surface-2 tabular-nums">
                {transition.number}
              </span>
              <span className="text-pretty">{transition.action}</span>
            </motion.li>
          ))}
        </ol>
      </section>
      <ControlTable
        rows={card.controls}
        label={t("documents.tabs.control.full")}
        elements={elementNames(report)}
      />
    </div>
  )
}
