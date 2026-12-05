"use client"

import { motion } from "motion/react"
import { useT } from "@/lib/i18n"
import { checkName } from "./check-status"
import type { Repair } from "./report"

export function RepairsList({ repairs }: { readonly repairs: Repair[] }) {
  const { t } = useT()
  if (repairs.length === 0) return null
  return (
    <section className="space-y-4">
      <h3 className="eyebrow">{t("risks.repairs.title")}</h3>
      <ol className="space-y-3">
        {repairs.map((repair, index) => (
          <motion.li
            key={`${repair.iteration}-${repair.action}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: Math.min(index, 10) * 0.04 }}
            className="space-y-1.5 border-l-2 border-signal/40 pl-4"
          >
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <span className="text-xs text-muted-foreground">
                {t("risks.repairs.iteration", { count: repair.iteration })}
              </span>
              <span>{checkName(t, repair.check)}</span>
              {[repair.operation_id, repair.machine_id, repair.element_id]
                .filter((code): code is string => code !== null)
                .map((code) => (
                  <span
                    key={code}
                    className="rounded-xs border border-line-strong bg-surface-2 px-1.5 py-px font-mono text-xs text-foreground/90 inset-shadow-bevel"
                  >
                    {code}
                  </span>
                ))}
            </p>
            <p className="font-mono text-xs break-all text-muted-foreground">{repair.problem}</p>
            <p className="font-mono text-xs break-all text-signal-ink">{repair.action}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  )
}
