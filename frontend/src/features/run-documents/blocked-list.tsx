"use client"

import { TriangleAlertIcon } from "lucide-react"
import { motion } from "motion/react"
import { type MessageKey, useT } from "@/lib/i18n"
import { Code } from "./chips"
import { rise } from "./motion"
import type { BlockedOperation } from "./report"

const KNOWN: Record<string, MessageKey> = {
  machine_unavailable: "documents.blocked.reasons.machine_unavailable",
  machine_not_listed_for_operation_in_A05_02:
    "documents.blocked.reasons.machine_not_listed_for_operation_in_A05_02",
  machine_missing_in_catalog: "documents.blocked.reasons.machine_missing_in_catalog",
  machine_not_found: "documents.blocked.reasons.machine_not_found",
  no_machines_listed: "documents.blocked.reasons.no_machines_listed",
  no_tool_for_element: "documents.blocked.reasons.no_tool_for_element",
  transition_check_failed: "documents.blocked.reasons.transition_check_failed",
}

interface Reason {
  readonly machine: string | null
  readonly key: MessageKey | null
  readonly detail: string
}

function codeOf(text: string): { readonly key: MessageKey | null; readonly detail: string } {
  const [head = "", ...rest] = text.split(":")
  const key = KNOWN[head.trim()] ?? null
  if (key === null) return { key: null, detail: text.trim() }
  return { key, detail: rest.join(":").trim() }
}

function parseReasons(reason: string): Reason[] {
  return reason
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map((part) => {
      const match = /^([A-Z][A-Z0-9_-]*\d)\s*:\s*(.*)$/.exec(part)
      if (match === null) return { machine: null, ...codeOf(part) }
      return { machine: match[1] ?? null, ...codeOf(match[2] ?? "") }
    })
}

export function BlockedList({ blocked }: { readonly blocked: BlockedOperation[] }) {
  const { t } = useT()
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
              <span className="font-mono text-xs text-muted-foreground">
                {operation.operation_id}
              </span>
              <span className="font-medium">{operation.name}</span>
            </p>
            <ul className="space-y-1.5 text-sm">
              {parseReasons(operation.reason).map((reason) => (
                <li
                  key={`${reason.machine ?? "none"}-${reason.key ?? ""}-${reason.detail}`}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1"
                >
                  {reason.machine !== null && <Code>{reason.machine}</Code>}
                  <span className="text-muted-foreground">
                    {reason.key === null ? null : t(reason.key)}
                  </span>
                  {reason.detail !== "" && (
                    <span className="min-w-0 font-mono text-xs break-all text-muted-foreground/80">
                      {reason.detail}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </motion.li>
        ))}
      </ul>
    </section>
  )
}
