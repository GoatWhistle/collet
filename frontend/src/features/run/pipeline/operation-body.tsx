"use client"

import { ClockIcon, ImageIcon, PinIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ControlTable, TransitionItem } from "@/features/run/documents"
import { type CatalogMachine, documentUrl, type RunReport } from "@/lib/api"
import { formatNumber, useReasonText, useT } from "@/lib/i18n"
import { Rejections } from "./rejections"
import { alternatives } from "./step-facts"

type Step = RunReport["steps"][number]

function elementNames(report: RunReport): ReadonlyMap<string, string> {
  const names = new Map<string, string>()
  for (const row of report.requirements)
    if (!names.has(row.element_id) && row.feature_type !== "")
      names.set(row.element_id, row.feature_type)
  return names
}

export interface OperationBodyProps {
  readonly report: RunReport
  readonly step: Step
  readonly machines: readonly CatalogMachine[]
}

export function OperationBody({ report, step, machines }: OperationBodyProps) {
  const { t, locale } = useT()
  const why = useReasonText()
  const machine = machines.find((item) => item.machine_id === step.machine_id)
  const card =
    report.cards.find(
      (item) => item.operation_id === step.operation_id && item.number === step.number,
    ) ?? (report.control?.operation_id === step.operation_id ? report.control : undefined)
  const transport = step.kind === "transport"
  const rejected = transport ? [] : alternatives(step)
  return (
    <>
      <div className="grid gap-1">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-medium">{step.machine_id}</span>
          <span className="text-sm text-muted-foreground">{machine?.model ?? step.workplace}</span>
        </p>
        {!transport && why(step.reason) !== "" && (
          <p className="text-sm text-pretty text-muted-foreground">{why(step.reason)}</p>
        )}
        <Rejections items={rejected} />
      </div>
      {card !== undefined && card.setup !== "" && (
        <p className="flex gap-2 text-sm text-pretty">
          <PinIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {card.setup}
        </p>
      )}
      {card !== undefined && card.transitions.length > 0 && (
        <ol className="grid gap-5">
          {card.transitions.map((transition, index) => (
            <TransitionItem key={transition.transition_id} transition={transition} index={index} />
          ))}
        </ol>
      )}
      {card !== undefined && card.controls.length > 0 && (
        <ControlTable
          rows={card.controls}
          label={t("documents.operations.controls")}
          elements={elementNames(report)}
        />
      )}
      {card?.sketch != null && (
        <Button variant="outline" asChild className="justify-self-start">
          <a href={documentUrl(report.run_id, "sketch")} target="_blank" rel="noreferrer">
            <ImageIcon data-icon="inline-start" aria-hidden="true" />
            {card.sketch}
          </a>
        </Button>
      )}
      <p className="inline-flex items-center gap-2 text-sm text-muted-foreground tabular-nums">
        <ClockIcon className="size-4" aria-hidden="true" />
        {t("run.step.times", {
          setup: formatNumber(locale, step.setup_min, 1),
          piece: formatNumber(locale, step.piece_min, 1),
        })}
      </p>
    </>
  )
}
