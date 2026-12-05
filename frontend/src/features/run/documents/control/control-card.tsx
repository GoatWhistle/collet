"use client"

import { PinIcon } from "lucide-react"
import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { rise } from "../../motion"
import { elementNames } from "../elements"
import { QuietEmpty } from "../pending-documents"
import type { RunReport } from "../report"
import { ControlTable } from "./control-table"

export function ControlCard({ report }: { readonly report: RunReport }) {
  const { t } = useT()
  const card = report.control
  if (card === null) return <QuietEmpty text={t("documents.control.empty")} />
  return (
    <div className="grid gap-6">
      <section className="grid gap-5 rounded-xl border border-line bg-surface-1 px-5 py-4 @2xl:grid-cols-2">
        <div className="grid content-start gap-1">
          <h3 className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-muted-foreground tabular-nums">{card.number}</span>
            <span className="text-title text-pretty">{card.name}</span>
          </h3>
          <p className="text-sm text-muted-foreground">{card.machine_id}</p>
          {card.setup !== "" && (
            <p className="mt-2 flex gap-2 text-sm text-pretty">
              <PinIcon
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              {card.setup}
            </p>
          )}
        </div>
        {card.transitions.length > 0 && (
          <ol className="grid content-start gap-3">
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
        )}
      </section>
      <ControlTable
        rows={card.controls}
        label={t("documents.tabs.control.full")}
        elements={elementNames(report)}
      />
    </div>
  )
}
