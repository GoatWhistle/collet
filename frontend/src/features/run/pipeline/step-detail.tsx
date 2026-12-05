"use client"

import { ArrowRightIcon, ClockIcon, RulerIcon, TriangleAlertIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { CatalogMachine, RunReport } from "@/lib/api"
import { formatNumber, formatSize, instrumentName, useReasonText, useT } from "@/lib/i18n"
import { RiskBadge } from "./risk-badge"
import { alternatives, blockedReasons, machineRisk, type Rejection } from "./step-facts"

type Report = RunReport
type Step = Report["steps"][number]
type Card = Report["cards"][number]

function Rejections({ items }: { readonly items: readonly Rejection[] }) {
  const why = useReasonText()
  if (items.length === 0) return null
  return (
    <ul className="grid gap-1 text-sm text-muted-foreground">
      {items.map((item) => (
        <li key={item.machineId}>
          <span className="text-foreground">{item.machineId}</span> — {why(item.code)}
        </li>
      ))}
    </ul>
  )
}

function Transitions({ card }: { readonly card: Card }) {
  const { t, locale } = useT()
  return (
    <ol className="grid gap-3">
      {card.transitions.map((transition) => {
        const mode = transition.mode
        const parts = [
          transition.tool === null
            ? null
            : `${transition.tool.resource_id} ${transition.tool.description}`,
          mode?.rpm == null ? null : t("run.step.rpm", { value: formatNumber(locale, mode.rpm) }),
          mode?.feed == null
            ? null
            : t("run.step.feed", { value: formatNumber(locale, mode.feed) }),
        ].filter((part) => part !== null)
        return (
          <li key={transition.number} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2">
            <span className="text-muted-foreground tabular-nums">{transition.number}</span>
            <span className="text-pretty">{transition.action}</span>
            {parts.length > 0 && (
              <span className="col-start-2 text-sm text-pretty text-muted-foreground tabular-nums">
                {parts.join(" · ")}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function Control({ card }: { readonly card: Card }) {
  const names = [...new Set(card.controls.map((row) => instrumentName(row.instrument)))]
  if (names.length === 0) return null
  return (
    <p className="flex gap-2 text-sm text-muted-foreground">
      <RulerIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="text-pretty">{names.join(", ")}</span>
    </p>
  )
}

function Footer({ step, card }: { readonly step: Step; readonly card: Card | undefined }) {
  const { t, locale } = useT()
  const pathname = usePathname()
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-4 text-sm">
      <span className="inline-flex items-center gap-2 text-muted-foreground tabular-nums">
        <ClockIcon className="size-4" aria-hidden="true" />
        {t("run.step.times", {
          setup: formatNumber(locale, step.setup_min, 1),
          piece: formatNumber(locale, step.piece_min, 1),
        })}
      </span>
      {card !== undefined && (
        <Link
          href={`${pathname}?tab=docs&doc=operations&op=${card.operation_id}`}
          scroll={false}
          className="inline-flex items-center gap-1.5 text-signal-ink hover:underline"
        >
          {t("run.step.openCard")}
          <ArrowRightIcon className="size-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

export interface RoutedBodyProps {
  readonly report: Report
  readonly step: Step
  readonly machines: readonly CatalogMachine[]
}

export function RoutedBody({ report, step, machines }: RoutedBodyProps) {
  const why = useReasonText()
  const machine = machines.find((item) => item.machine_id === step.machine_id)
  const card = report.cards.find(
    (item) => item.operation_id === step.operation_id && item.number === step.number,
  )
  const transport = step.kind === "transport"
  return (
    <>
      <div className="grid gap-1">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-medium">{step.machine_id}</span>
          <span className="text-sm text-muted-foreground">{machine?.model ?? step.workplace}</span>
          <RiskBadge risk={machineRisk(report, step.machine_id)} />
        </p>
        {step.reason !== "" && !transport && (
          <p className="text-sm text-pretty text-muted-foreground">{why(step.reason)}</p>
        )}
      </div>
      <Rejections items={transport ? [] : alternatives(step)} />
      {card !== undefined && card.setup !== "" && (
        <p className="text-sm text-pretty text-muted-foreground">{card.setup}</p>
      )}
      {card !== undefined && card.transitions.length > 0 && <Transitions card={card} />}
      {card !== undefined && <Control card={card} />}
      <Footer step={step} card={card} />
    </>
  )
}

export function BlockedBody({ operation }: { readonly operation: Report["blocked"][number] }) {
  const { t } = useT()
  return (
    <>
      <p className="inline-flex items-center gap-2 text-warning">
        <TriangleAlertIcon className="size-4" aria-hidden="true" />
        {t("run.step.blockedReason")}
      </p>
      <Rejections items={blockedReasons(operation.reason)} />
    </>
  )
}

export function BlankBody({ report }: { readonly report: Report }) {
  const { t, locale } = useT()
  const { task, geometry } = report
  const found = geometry.matches.filter((match) => match.status === "matched").length
  return (
    <div className="grid gap-2 tabular-nums">
      <p>
        {task.material} · {t("run.step.pieces", { value: formatNumber(locale, task.batch) })}
      </p>
      <p className="text-muted-foreground">
        {t("run.step.sizes", {
          blank: formatSize(locale, task.blank_mm),
          part: formatSize(locale, task.part_mm),
        })}
      </p>
      <p className="text-sm text-muted-foreground">
        {t("run.step.matched", {
          found: String(found),
          total: String(geometry.matches.length),
          file: geometry.source_file,
        })}
      </p>
    </div>
  )
}
