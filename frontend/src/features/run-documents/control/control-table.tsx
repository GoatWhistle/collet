"use client"

import { motion } from "motion/react"
import { Fragment } from "react"
import { instrumentName, readableMeasure, readableParameter, useT } from "@/lib/i18n"
import { rise } from "../motion"
import type { ControlRow } from "../report"
import { Criterion } from "./criterion"
import { groupByElement, isPrecise } from "./tolerance"

export interface ControlTableProps {
  readonly rows: ControlRow[]
  readonly label: string
  readonly elements?: ReadonlyMap<string, string>
}

export function ControlTable({ rows, label, elements }: ControlTableProps) {
  const { t, locale } = useT()
  const mm = t("common.units.mm")
  const view = (row: ControlRow) => ({
    key: `${row.number}-${row.requirement_id}`,
    number: row.number,
    parameter: readableParameter(row.parameter),
    criterion: readableMeasure(row.criterion, locale, mm),
    precise: isPrecise(row.criterion),
    instrument: instrumentName(readableMeasure(row.instrument, locale, mm)),
    instrumentFull: readableMeasure(row.instrument, locale, mm),
    requirement: row.requirement_id,
  })
  const groups = groupByElement(rows).map((group) => ({
    element: group.element,
    name: elements?.get(group.element),
    rows: group.rows.map(view),
  }))
  let index = 0
  return (
    <section aria-label={label}>
      <div className="grid gap-3 sm:hidden">
        {groups.map((group) => (
          <div key={group.element} className="rounded-lg border border-line bg-surface-1">
            <p className="flex items-baseline gap-2 border-b border-line px-4 py-2.5 font-medium">
              {group.element}
              {group.name !== undefined && (
                <span className="text-sm font-normal text-muted-foreground">{group.name}</span>
              )}
            </p>
            <ul className="divide-y divide-line">
              {group.rows.map((row) => (
                <li key={row.key} className="space-y-1 px-4 py-3">
                  <p>{row.parameter}</p>
                  <Criterion text={row.criterion} precise={row.precise} />
                  <p className="text-sm text-muted-foreground" title={row.instrumentFull}>
                    {row.instrument}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto overscroll-x-contain rounded-xl border border-line bg-surface-1 shadow-e1 sm:block">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-line text-muted-foreground">
            <tr>
              <th scope="col" className="w-14 px-4 py-3 font-normal">
                {t("documents.control.number")}
              </th>
              <th scope="col" className="px-3 py-3 font-normal">
                {t("documents.control.parameter")}
              </th>
              <th scope="col" className="px-3 py-3 font-normal">
                {t("documents.control.criterion")}
              </th>
              <th scope="col" className="px-3 py-3 font-normal">
                {t("documents.control.instrument")}
              </th>
              <th scope="col" className="px-4 py-3 text-right font-normal">
                {t("documents.control.requirement")}
              </th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <Fragment key={group.element}>
                <tr className="border-t border-line first:border-t-0">
                  <th
                    scope="rowgroup"
                    colSpan={5}
                    className="bg-surface-2/60 px-4 py-2 text-left font-medium"
                  >
                    {group.element}
                    {group.name !== undefined && (
                      <span className="ml-2 font-normal text-muted-foreground">{group.name}</span>
                    )}
                  </th>
                </tr>
                {group.rows.map((row) => {
                  index += 1
                  return (
                    <motion.tr
                      key={row.key}
                      {...rise(index)}
                      className="border-t border-line align-top transition-colors duration-150 hover:bg-surface-2/50"
                    >
                      <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
                        {row.number}
                      </td>
                      <td className="px-3 py-2.5">{row.parameter}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <Criterion text={row.criterion} precise={row.precise} />
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground" title={row.instrumentFull}>
                        {row.instrument}
                      </td>
                      <td className="px-4 py-2.5 text-right text-muted-foreground">
                        {row.requirement}
                      </td>
                    </motion.tr>
                  )
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
