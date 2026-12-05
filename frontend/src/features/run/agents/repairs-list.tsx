"use client"

import { motion } from "motion/react"
import { useCallback } from "react"
import { useReasonText, useT } from "@/lib/i18n"
import { operationNumber } from "../shell/operation-numbers"
import { checkName } from "./check-status"
import type { RunReport } from "./report"

export function RepairsList({ report }: { readonly report: RunReport }) {
  const { t } = useT()
  const rename = useCallback((value: string) => operationNumber(report, value), [report])
  const why = useReasonText(rename)
  const repairs = report.repairs
  if (repairs.length === 0) return null
  return (
    <section className="grid gap-3">
      <h2 className="text-title">{t("risks.repairs.title")}</h2>
      <ol className="space-y-3">
        {repairs.map((repair, index) => (
          <motion.li
            key={`${repair.iteration}-${repair.action.text}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: Math.min(index, 10) * 0.04 }}
            className="space-y-1.5 border-l-2 border-signal/40 pl-4"
          >
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <span>{checkName(t, repair.check)}</span>
              {[
                repair.operation_id === null ? null : operationNumber(report, repair.operation_id),
                repair.machine_id,
                repair.element_id,
              ]
                .filter((code): code is string => code !== null)
                .map((code) => (
                  <span key={code} className="text-muted-foreground">
                    {code}
                  </span>
                ))}
            </p>
            <p className="text-sm text-muted-foreground">{why(repair.problem)}</p>
            <p className="text-sm">{why(repair.action)}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  )
}
