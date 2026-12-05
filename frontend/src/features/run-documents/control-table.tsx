"use client"

import { instrumentName, readableMeasure, readableParameter, useT } from "@/lib/i18n"
import type { ControlRow } from "./report"

export interface ControlTableProps {
  readonly rows: ControlRow[]
  readonly label: string
}

export function ControlTable({ rows, label }: ControlTableProps) {
  const { t, locale } = useT()
  const mm = t("common.units.mm")
  const view = rows.map((row) => ({
    key: `${row.number}-${row.requirement_id}`,
    number: row.number,
    element: row.element_id,
    parameter: readableParameter(row.parameter),
    criterion: readableMeasure(row.criterion, locale, mm),
    instrument: instrumentName(readableMeasure(row.instrument, locale, mm)),
    instrumentFull: readableMeasure(row.instrument, locale, mm),
    requirement: row.requirement_id,
  }))
  return (
    <section aria-label={label}>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface-1 sm:hidden">
        {view.map((row) => (
          <li key={row.key} className="space-y-1 px-4 py-3">
            <p className="flex items-baseline gap-2">
              <span className="font-mono text-sm text-muted-foreground">{row.element}</span>
              <span>{row.parameter}</span>
            </p>
            <p className="font-medium tabular-nums">{row.criterion}</p>
            <p className="text-sm text-muted-foreground" title={row.instrumentFull}>
              {row.instrument}
            </p>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto overscroll-x-contain rounded-lg border border-line bg-surface-1 sm:block">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-line text-muted-foreground">
            <tr>
              <th scope="col" className="w-12 px-4 py-2.5 font-normal">
                {t("documents.control.number")}
              </th>
              <th scope="col" className="px-3 py-2.5 font-normal">
                {t("documents.control.parameter")}
              </th>
              <th scope="col" className="px-3 py-2.5 font-normal">
                {t("documents.control.criterion")}
              </th>
              <th scope="col" className="px-3 py-2.5 font-normal">
                {t("documents.control.instrument")}
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-normal">
                {t("documents.control.requirement")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {view.map((row) => (
              <tr key={row.key} className="align-top">
                <td className="px-4 py-2.5 font-mono text-muted-foreground">{row.number}</td>
                <td className="px-3 py-2.5">
                  <span className="mr-2 font-mono text-muted-foreground">{row.element}</span>
                  {row.parameter}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">{row.criterion}</td>
                <td className="px-3 py-2.5 text-muted-foreground" title={row.instrumentFull}>
                  {row.instrument}
                </td>
                <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">
                  {row.requirement}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
