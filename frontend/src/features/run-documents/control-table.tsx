"use client"

import { useT } from "@/lib/i18n"
import { Code } from "./chips"
import type { ControlRow } from "./report"

export interface ControlTableProps {
  readonly rows: ControlRow[]
  readonly label: string
}

export function ControlTable({ rows, label }: ControlTableProps) {
  const { t } = useT()
  return (
    <section aria-label={label}>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface-1 sm:hidden">
        {rows.map((row) => (
          <li key={`${row.number}-${row.requirement_id}`} className="space-y-1.5 px-4 py-3">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-mono text-xs text-muted-foreground">{row.number}</span>
              <Code>{row.element_id}</Code>
              <span>{row.parameter.replaceAll("_", " ")}</span>
            </p>
            <p className="text-sm font-medium tabular-nums">{row.criterion}</p>
            <p className="text-xs text-muted-foreground">
              {row.instrument}
              <span className="ml-2 font-mono">{row.requirement_id}</span>
            </p>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto overscroll-x-contain rounded-lg border border-line bg-surface-1 inset-shadow-bevel sm:block">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead className="eyebrow border-b border-line-strong bg-sunken/70">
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
            {rows.map((row) => (
              <tr
                key={`${row.number}-${row.requirement_id}`}
                className="align-top transition-colors duration-(--duration-fast) hover:bg-surface-2/60"
              >
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.number}</td>
                <td className="px-3 py-3">
                  <span className="flex flex-wrap items-center gap-2">
                    <Code>{row.element_id}</Code>
                    <span>{row.parameter.replaceAll("_", " ")}</span>
                  </span>
                </td>
                <td className="px-3 py-3 whitespace-nowrap tabular-nums">{row.criterion}</td>
                <td className="px-3 py-3 text-muted-foreground">
                  <span className="block">{row.instrument}</span>
                  {row.instrument_id !== null && (
                    <span className="font-mono text-xs text-muted-foreground/70">
                      {row.instrument_id}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                  {row.requirement_id}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
