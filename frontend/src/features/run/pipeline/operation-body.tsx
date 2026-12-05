"use client"

import { ClockIcon, FileTextIcon } from "lucide-react"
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
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm">
      <span className="text-pretty">{transition.action}</span>
      {transition.tool !== null && (
        <span className="font-medium">{transition.tool.resource_id}</span>
      )}
      {values.length > 0 && (
        <span className="text-muted-foreground tabular-nums">{values.join(", ")}</span>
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
    <>
      <div className="grid gap-1">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-medium">{step.machine_id}</span>
          <span className="text-sm text-muted-foreground">{machine?.model ?? step.workplace}</span>
        </p>
        {step.reason !== "" && !transport && (
          <p className="text-sm text-pretty text-muted-foreground">{why(step.reason)}</p>
        )}
        <Rejections items={rejected} />
      </div>
      {card !== undefined && card.transitions.length > 0 && (
        <ol className="grid gap-2">
          {card.transitions.map((transition) => (
            <TransitionLine key={transition.transition_id} transition={transition} />
          ))}
        </ol>
      )}
      <p className="inline-flex items-center gap-2 text-sm text-muted-foreground tabular-nums">
        <ClockIcon className="size-4" aria-hidden="true" />
        {t("run.step.times", {
          setup: formatNumber(locale, step.setup_min, 1),
          piece: formatNumber(locale, step.piece_min, 1),
        })}
      </p>
      {card !== undefined && (
        <Button
          variant="ghost"
          className="-ml-2.5 h-10 justify-self-start max-sm:h-11"
          onClick={() => onCard(step.number)}
        >
          <FileTextIcon data-icon="inline-start" aria-hidden="true" />
          {t("run.step.card")}
        </Button>
      )}
    </>
  )
}
