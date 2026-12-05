"use client"

import { useEffect, useState } from "react"
import { useT } from "@/lib/i18n"
import { OperationCard } from "./operation-card"
import { QuietEmpty } from "./pending-documents"
import type { RunReport } from "./report"

export function OperationCards({
  report,
  focus,
}: {
  readonly report: RunReport
  readonly focus: string | null
}) {
  const { t } = useT()
  const first = focus ?? report.cards[0]?.operation_id
  const [open, setOpen] = useState<ReadonlySet<string>>(
    () => new Set(first === undefined ? [] : [first]),
  )
  useEffect(() => {
    if (focus === null) return
    setOpen((current) => new Set([...current, focus]))
    const timer = window.setTimeout(
      () => document.getElementById(`op-${focus}`)?.scrollIntoView({ block: "start" }),
      60,
    )
    return () => window.clearTimeout(timer)
  }, [focus])
  if (report.cards.length === 0) return <QuietEmpty text={t("documents.operations.empty")} />
  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  return (
    <ol className="space-y-1">
      {report.cards.map((card, index) => (
        <OperationCard
          key={`${card.number}-${card.operation_id}`}
          card={card}
          index={index}
          open={open.has(card.operation_id)}
          onToggle={() => toggle(card.operation_id)}
        />
      ))}
    </ol>
  )
}
