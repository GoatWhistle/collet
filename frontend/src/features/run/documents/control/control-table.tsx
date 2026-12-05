"use client"

import { motion } from "motion/react"
import { instrumentName, readableMeasure, readableParameter, useT } from "@/lib/i18n"
import { rise } from "../../motion"
import type { ControlRow } from "../report"
import { Criterion } from "./criterion"
import { groupByElement, isPrecise } from "./tolerance"

export interface ControlTableProps {
  readonly rows: ControlRow[]
  readonly label: string
  readonly elements: ReadonlyMap<string, string>
}

export function ControlTable({ rows, label, elements }: ControlTableProps) {
  const { t, locale } = useT()
  const mm = t("common.units.mm")
  let index = 0
  return (
    <section aria-label={label} className="grid gap-5">
      {groupByElement(rows).map((group) => (
        <div key={group.element} className="grid gap-2">
          <p className="flex items-baseline gap-2 font-medium">
            {group.element}
            {elements.has(group.element) && (
              <span className="text-sm font-normal text-muted-foreground">
                {elements.get(group.element)}
              </span>
            )}
          </p>
          <ul className="grid gap-2.5 border-l border-line pl-3">
            {group.rows.map((row) => {
              const instrument = readableMeasure(row.instrument, locale, mm)
              return (
                <motion.li
                  key={`${row.number}-${row.requirement_id}`}
                  {...rise(index++)}
                  className="grid gap-0.5"
                >
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span>{readableParameter(row.parameter)}</span>
                    <Criterion
                      text={readableMeasure(row.criterion, locale, mm)}
                      precise={isPrecise(row.criterion)}
                    />
                  </p>
                  <p className="text-sm text-muted-foreground" title={instrument}>
                    {instrumentName(instrument)}
                  </p>
                </motion.li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}
