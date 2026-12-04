"use client"

import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { Code } from "./chips"
import { ControlTable } from "./control-table"
import { rise } from "./motion"
import { QuietEmpty } from "./pending-documents"
import type { RunReport } from "./report"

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
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-mono text-xs text-muted-foreground">{card.number}</span>
            <span className="font-medium">{card.name}</span>
            <Code>{card.machine_id}</Code>
          </p>
          <p className="text-sm text-muted-foreground">{card.setup}</p>
          {fixtures.map((item) => (
            <p key={item.resource_id} className="flex flex-wrap items-baseline gap-2 text-sm">
              <Code>{item.resource_id}</Code>
              <span className="text-muted-foreground">{item.description}</span>
            </p>
          ))}
        </div>
        <ol className="space-y-3">
          {card.transitions.map((transition, index) => (
            <motion.li
              key={transition.transition_id}
              {...rise(index)}
              className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 text-sm"
            >
              <span className="font-mono text-xs text-muted-foreground">{transition.number}</span>
              <span className="text-pretty">{transition.action}</span>
            </motion.li>
          ))}
        </ol>
      </div>
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground">
          {t("documents.control.rows", { count: card.controls.length })}
        </p>
        <ControlTable rows={card.controls} label={t("documents.tabs.control.full")} />
      </div>
    </div>
  )
}
