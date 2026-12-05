"use client"

import { FileTextIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { CatalogMachine, RunReport } from "@/lib/api"
import { formatNumber, useReasonText, useT } from "@/lib/i18n"
import { Rejections } from "./rejections"
import { alternatives } from "./step-facts"

type Step = RunReport["steps"][number]
type Transition = RunReport["cards"][number]["transitions"][number]

function TransitionLine({ transition }: { readonly transition: Transition }) {
  const { t, locale } = useT()
  const mode = transition.mode
  const values =
    mode === null
      ? []
      : [
          `${t("documents.operations.rpm")} ${formatNumber(locale, mode.rpm)} ${t("common.units.rpm")}`,
          `${t("documents.operations.feed")} ${formatNumber(locale, mode.feed)} ${t("common.units.feed")}`,
          ...(mode.depth === null
            ? []
            : [
                `${t("documents.operations.depth")} ${formatNumber(locale, mode.depth, 2)} ${t("common.units.mm")}`,
              ]),
        ]
  return (
    <li className="grid gap-1">
      <p className="text-balance">{transition.action}</p>
      {transition.tool !== null && (
        <p className="text-pretty text-muted-foreground">{transition.tool.description}</p>
      )}
      {values.length > 0 && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground tabular-nums">
          {values.map((value) => (
            <span key={value} className="whitespace-nowrap">
              {value}
            </span>
          ))}
        </p>
      )}
    </li>
  )
}

export interface OperationBodyProps {
  readonly report: RunReport
  readonly step: Step
  readonly machines: readonly CatalogMachine[]
  readonly onCard: (number: string) => void
}

export function OperationBody({ report, step, machines, onCard }: OperationBodyProps) {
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
    <div className="grid gap-4 text-sm">
      <section className="grid gap-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-medium">{step.machine_id}</span>
          <span className="text-muted-foreground">{machine?.model ?? step.workplace}</span>
        </p>
        {step.reason !== "" && !transport && (
          <p className="text-pretty text-muted-foreground">{why(step.reason)}</p>
        )}
        <Rejections items={rejected} />
      </section>
      {card !== undefined && card.transitions.length > 0 && (
        <ol className="grid gap-3 border-t border-line pt-4">
          {card.transitions.map((transition) => (
            <TransitionLine key={transition.transition_id} transition={transition} />
          ))}
        </ol>
      )}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <span className="text-muted-foreground tabular-nums">
          {t("run.step.times", {
            setup: formatNumber(locale, step.setup_min, 1),
            piece: formatNumber(locale, step.piece_min, 1),
          })}
        </span>
        {card !== undefined && (
          <Button variant="outline" onClick={() => onCard(step.number)}>
            <FileTextIcon data-icon="inline-start" aria-hidden="true" />
            {t("run.step.card")}
          </Button>
        )}
      </footer>
    </div>
  )
}
