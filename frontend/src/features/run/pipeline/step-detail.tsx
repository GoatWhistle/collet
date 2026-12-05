"use client"

import { TriangleAlertIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import type { CatalogMachine, RunReport } from "@/lib/api"
import { formatNumber, formatSize, useReasonText, useT } from "@/lib/i18n"
import { RiskBadge } from "./risk-badge"
import { alternatives, blockedReasons, machineRisk, type Rejection } from "./step-facts"

type Report = RunReport
type Step = Report["steps"][number]

function Section({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <section className="grid gap-2">
      <h3 className="text-sm text-muted-foreground">{label}</h3>
      {children}
    </section>
  )
}

function Fact({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="well grid content-start gap-1 rounded-lg px-3 py-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm tabular-nums">{children}</span>
    </div>
  )
}

function Rejections({ items }: { readonly items: readonly Rejection[] }) {
  const why = useReasonText()
  return (
    <ul className="grid gap-1.5 text-sm">
      {items.map((item) => (
        <li key={item.machineId} className="flex gap-3">
          <span className="w-12 shrink-0 font-mono text-muted-foreground">{item.machineId}</span>
          <span>{why(item.code)}</span>
        </li>
      ))}
    </ul>
  )
}

function Elements({ report, ids }: { readonly report: Report; readonly ids: readonly string[] }) {
  const { t, locale } = useT()
  if (ids.includes("*")) return <p className="text-sm">{t("run.step.allElements")}</p>
  return (
    <ul className="grid gap-1.5">
      {ids.map((id) => {
        const match = report.geometry.matches.find((item) => item.element_id === id)
        return (
          <li key={id} className="flex items-baseline gap-3 text-sm">
            <Badge variant="secondary" className="shrink-0 font-mono">
              {id}
            </Badge>
            <span className="min-w-0 flex-1 text-pretty">{match?.feature_type}</span>
            {match?.depth_mm != null && (
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {t("run.step.depth", { value: formatNumber(locale, match.depth_mm, 2) })}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Transitions({ report, step }: { readonly report: Report; readonly step: Step }) {
  const { t, locale } = useT()
  const card = report.cards.find(
    (item) => item.operation_id === step.operation_id && item.number === step.number,
  )
  if (card === undefined || card.transitions.length === 0) return null
  return (
    <Section label={t("run.step.transitions")}>
      <ol className="grid gap-3">
        {card.transitions.map((transition) => (
          <li key={transition.number} className="flex gap-3 text-sm">
            <span className="w-5 shrink-0 font-mono text-muted-foreground">
              {transition.number}
            </span>
            <div className="grid min-w-0 gap-1">
              <span className="text-pretty">{transition.action}</span>
              {transition.tool !== null && (
                <span className="text-muted-foreground">{transition.tool.description}</span>
              )}
              {transition.mode?.rpm != null && transition.mode.feed != null && (
                <span className="flex flex-wrap gap-x-3 text-muted-foreground tabular-nums">
                  <span>
                    {t("run.step.rpm", { value: formatNumber(locale, transition.mode.rpm) })}
                  </span>
                  <span>
                    {t("run.step.feed", { value: formatNumber(locale, transition.mode.feed) })}
                  </span>
                </span>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}

export interface RoutedBodyProps {
  readonly report: Report
  readonly step: Step
  readonly machines: readonly CatalogMachine[]
  readonly changed: boolean
}

export function RoutedBody({ report, step, machines, changed }: RoutedBodyProps) {
  const { t, locale } = useT()
  const why = useReasonText()
  const machine = machines.find((item) => item.machine_id === step.machine_id)
  const rejected = alternatives(step)
  const minutes = (value: number) =>
    t("run.step.minutes", { value: formatNumber(locale, value, 1) })
  return (
    <>
      <Section label={t("run.step.machine")}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-sm">{step.machine_id}</span>
          <span className="text-sm text-muted-foreground">{machine?.model ?? step.workplace}</span>
        </div>
        <RiskBadge risk={machineRisk(report, step.machine_id)} />
      </Section>
      {step.reason !== "" && (
        <Section label={t("run.step.why")}>
          <p className="text-pretty">{why(step.reason)}</p>
        </Section>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Fact label={t("run.step.setup")}>{minutes(step.setup_min)}</Fact>
        <Fact label={t("run.step.piece")}>{minutes(step.piece_min)}</Fact>
      </div>
      {step.element_ids.length > 0 && (
        <Section label={t("run.step.elements")}>
          <Elements report={report} ids={step.element_ids} />
          {!changed && <p className="text-sm text-muted-foreground">{t("run.step.unchanged")}</p>}
        </Section>
      )}
      <Transitions report={report} step={step} />
      {rejected.length > 0 && (
        <Section label={t("run.step.alternatives")}>
          <Rejections items={rejected} />
        </Section>
      )}
    </>
  )
}

export function BlockedBody({
  report,
  operation,
}: {
  readonly report: Report
  readonly operation: Report["blocked"][number]
}) {
  const { t } = useT()
  return (
    <>
      <span className="inline-flex items-center gap-2 text-sm text-warning">
        <TriangleAlertIcon className="size-4" aria-hidden="true" />
        {t("run.step.blockedReason")}
      </span>
      <Section label={t("run.step.alternatives")}>
        <Rejections items={blockedReasons(operation.reason)} />
      </Section>
      {operation.element_ids.length > 0 && (
        <Section label={t("run.step.elements")}>
          <Elements report={report} ids={operation.element_ids} />
        </Section>
      )}
    </>
  )
}

export function BlankBody({ report }: { readonly report: Report }) {
  const { t, locale } = useT()
  const { task } = report
  const size = (value: readonly number[]) =>
    t("run.step.millimetres", { value: formatSize(locale, value) })
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Fact label={t("run.step.material")}>{task.material}</Fact>
        <Fact label={t("run.step.batch")}>
          {t("run.step.pieces", { value: formatNumber(locale, task.batch) })}
        </Fact>
        <Fact label={t("run.step.blankSize")}>{size(task.blank_mm)}</Fact>
        <Fact label={t("run.step.partSize")}>{size(task.part_mm)}</Fact>
      </div>
      <Section label={t("run.step.elements")}>
        <p className="text-sm text-pretty">{task.elements}</p>
      </Section>
    </>
  )
}
