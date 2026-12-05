"use client"

import { TriangleAlertIcon } from "lucide-react"
import { motion } from "motion/react"
import { useReasonText, useT } from "@/lib/i18n"
import { Code } from "./chips"
import { rise } from "./motion"
import type { BlockedOperation } from "./report"

export interface Reason {
  readonly machines: string[]
  readonly detail: string
}

export function groupReasons(reason: string): Reason[] {
  const grouped = new Map<string, Reason>()
  for (const part of splitReasons(reason)) {
    const id = part.detail
    const known = grouped.get(id)
    if (known === undefined)
      grouped.set(id, { ...part, machines: part.machine === null ? [] : [part.machine] })
    else if (part.machine !== null) known.machines.push(part.machine)
  }
  return [...grouped.values()]
}

function splitReasons(reason: string) {
  return reason
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map((part) => {
      const match = /^([A-Z][A-Z0-9_-]*\d)\s*:\s*(.*)$/.exec(part)
      if (match === null) return { machine: null, detail: part }
      return { machine: match[1] ?? null, detail: (match[2] ?? "").trim() }
    })
}

export function BlockedList({ blocked }: { readonly blocked: BlockedOperation[] }) {
  const { t } = useT()
  const why = useReasonText()
  if (blocked.length === 0) return null
  return (
    <section className="space-y-4 rounded-xl border border-warning/25 bg-warning/5 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <TriangleAlertIcon className="mt-0.5 size-5 text-warning" aria-hidden="true" />
        <div>
          <h3 className="text-subtitle">{t("documents.blocked.title")}</h3>
          <p className="text-sm text-muted-foreground">{t("documents.blocked.hint")}</p>
        </div>
      </div>
      <ul className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
        {blocked.map((operation, index) => (
          <motion.li key={operation.operation_id} {...rise(index)} className="space-y-2 sm:pl-8">
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-sm text-muted-foreground">
                {operation.operation_id}
              </span>
              <span className="font-medium">{operation.name}</span>
            </p>
            <ul className="space-y-1.5 text-sm">
              {groupReasons(operation.reason).map((reason) => (
                <li key={reason.detail} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {reason.machines.length > 0 && <Code>{reason.machines.join(", ")}</Code>}
                  <span className="text-muted-foreground">{why(reason.detail)}</span>
                </li>
              ))}
            </ul>
          </motion.li>
        ))}
      </ul>
    </section>
  )
}
