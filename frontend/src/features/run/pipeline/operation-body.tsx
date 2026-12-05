"use client"

import { FileTextIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { CatalogMachine, RunReport } from "@/lib/api"
import { formatNumber, useReasonText, useT } from "@/lib/i18n"
import { Rejections } from "./rejections"
import { alternatives } from "./step-facts"

type Step = RunReport["steps"][number]
type Transition = RunReport["cards"][number]["transitions"][number]

interface ToolGroup {
  readonly tool: string | null
  readonly items: readonly { readonly transition: Transition; readonly order: number }[]
}

function toolGroups(transitions: readonly Transition[]): ToolGroup[] {
  const groups: { tool: string | null; items: { transition: Transition; order: number }[] }[] = []
  transitions.forEach((transition, order) => {
    const tool = transition.tool?.description ?? null
    const last = groups.at(-1)
    if (last !== undefined && last.tool === tool) last.items.push({ transition, order })
    else groups.push({ tool, items: [{ transition, order }] })
  })
  return groups
}

function TransitionLine({
  transition,
  order,
}: {
  readonly transition: Transition
  readonly order: number
}) {
  const { t, locale } = useT()
  const mode = transition.mode
  const values =
    mode === null
      ? []
      : [
          t("run.step.rpm", { value: formatNumber(locale, mode.rpm) }),
          t("run.step.feed", { value: formatNumber(locale, mode.feed) }),
          ...(mode.depth === null
            ? []
            : [t("run.step.depth", { value: formatNumber(locale, mode.depth, 2) })]),
        ]
  return (
    <li className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2 gap-y-0.5">
      <span className="text-muted-foreground tabular-nums">{order + 1}</span>
      <p className="text-pretty">{transition.action}</p>
      {values.length > 0 && (
        <p className="col-start-2 flex flex-wrap gap-x-4 gap-y-0.5 text-muted-foreground tabular-nums">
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

function Transitions({ transitions }: { readonly transitions: readonly Transition[] }) {
  return (
    <div className="grid gap-4 border-t border-line pt-4">
      {toolGroups(transitions).map((group) => (
        <section key={group.items[0]?.transition.transition_id} className="grid gap-2.5">
          {group.tool !== null && <p className="text-pretty text-muted-foreground">{group.tool}</p>}
          <ol className="grid gap-2.5">
            {group.items.map(({ transition, order }) => (
              <TransitionLine
                key={transition.transition_id}
                transition={transition}
                order={order}
              />
            ))}
          </ol>
        </section>
      ))}
    </div>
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
        {step.reason.text !== "" && !transport && (
          <p className="text-pretty text-muted-foreground first-letter:uppercase">
            {why(step.reason.text)}
          </p>
        )}
        <Rejections items={rejected} />
      </section>
      {card !== undefined && card.transitions.length > 0 && (
        <Transitions transitions={card.transitions} />
      )}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <span className="text-muted-foreground tabular-nums first-letter:uppercase">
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
