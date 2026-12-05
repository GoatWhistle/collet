"use client"

import { useReasonText, useT } from "@/lib/i18n"
import type { Reason } from "./step-facts"

export function useReasonLines(): (reasons: readonly Reason[]) => string[] {
  const { t } = useT()
  const why = useReasonText()
  return (reasons) => {
    const merged = new Map<string, Set<string>>()
    for (const reason of reasons) {
      const text = why(reason.detail)
      const machines = merged.get(text) ?? new Set<string>()
      for (const machine of reason.machines) machines.add(machine)
      merged.set(text, machines)
    }
    const off = why("machine_unavailable")
    return [...merged].map(([text, set]) => {
      const machines = [...set]
      const reason = text === off && machines.length > 1 ? t("run.why.unavailableMany") : text
      return machines.length === 0
        ? reason
        : t("run.why.line", { machines: machines.join(", "), reason })
    })
  }
}

export function Rejections({ items }: { readonly items: readonly Reason[] }) {
  const lines = useReasonLines()
  if (items.length === 0) return null
  return (
    <ul className="grid gap-1 text-sm text-muted-foreground">
      {lines(items).map((line) => (
        <li key={line} className="text-pretty">
          {line}
        </li>
      ))}
    </ul>
  )
}
