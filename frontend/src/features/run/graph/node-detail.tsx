"use client"

import { TriangleAlertIcon } from "lucide-react"
import { TransitionItem } from "@/features/run/documents"
import type { CatalogMachine, RunReport } from "@/lib/api"
import { formatNumber, useReasonText, useT } from "@/lib/i18n"
import type { GraphNode, Link } from "./layout"
import { useRuleLabel } from "./use-rule-label"

function LinkList({
  title,
  links,
  other,
  nodes,
  onLinks,
}: {
  readonly title: string
  readonly links: readonly Link[]
  readonly other: (link: Link) => string
  readonly nodes: ReadonlyMap<string, GraphNode>
  readonly onLinks: (links: readonly Link[]) => void
}) {
  const label = useRuleLabel()
  if (links.length === 0) return null
  return (
    <section className="grid gap-1.5">
      <h3 className="eyebrow">{title}</h3>
      <ul className="grid gap-0.5">
        {links.map((link) => {
          const id = other(link)
          const node = nodes.get(id)
          return (
            <li key={`${link.before}>${link.after}`}>
              <button
                type="button"
                onClick={() => onLinks([link])}
                className="grid min-h-9 w-full grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-2 rounded-md px-2 text-left outline-none transition-colors hover:bg-surface-3/70 focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:min-h-11"
              >
                <span className="font-medium tabular-nums">{id}</span>
                <span lang="ru" className="truncate text-muted-foreground">
                  {node?.step?.name ?? node?.blocked?.name ?? ""}
                </span>
                <span className="rounded-md border border-line-strong bg-surface-2 px-1.5 py-0.5 text-xs font-medium">
                  {label.short(link)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export interface NodeDetailProps {
  readonly report: RunReport
  readonly node: GraphNode
  readonly links: readonly Link[]
  readonly nodes: ReadonlyMap<string, GraphNode>
  readonly machines: readonly CatalogMachine[]
  readonly onLinks: (links: readonly Link[]) => void
}

type Step = RunReport["steps"][number]

function StepFacts({
  report,
  step,
  machines,
}: {
  readonly report: RunReport
  readonly step: Step
  readonly machines: readonly CatalogMachine[]
}) {
  const { t, locale } = useT()
  const why = useReasonText()
  const card =
    report.cards.find((c) => c.number === step.number) ??
    (report.control?.operation_id === step.operation_id ? report.control : undefined)
  const machine = machines.find((item) => item.machine_id === step.machine_id)
  const transitions = card?.transitions ?? []
  return (
    <>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
        <dt className="text-muted-foreground">{t("graph.node.machine")}</dt>
        <dd>
          <span className="font-medium">{step.machine_id}</span>{" "}
          <span className="text-muted-foreground">{machine?.model ?? step.workplace}</span>
        </dd>
        {step.element_ids.length > 0 && (
          <>
            <dt className="text-muted-foreground">{t("graph.node.elements")}</dt>
            <dd className="tabular-nums">
              {step.element_ids.includes("*")
                ? t("graph.node.allElements")
                : step.element_ids.join(", ")}
            </dd>
          </>
        )}
        <dd className="col-span-2 text-muted-foreground tabular-nums first-letter:uppercase">
          {t("run.step.times", {
            setup: formatNumber(locale, step.setup_min, 1),
            piece: formatNumber(locale, step.piece_min, 1),
          })}
        </dd>
      </dl>
      {step.reason.text !== "" && step.kind !== "transport" && (
        <p className="text-pretty text-muted-foreground first-letter:uppercase">
          {why(step.reason.text)}
        </p>
      )}
      <section className="grid gap-3 border-t border-line pt-4">
        <h3 className="eyebrow">{t("graph.node.params")}</h3>
        {transitions.length > 0 ? (
          <ol className="grid gap-4">
            {transitions.map((transition, index) => (
              <TransitionItem
                key={transition.transition_id}
                transition={transition}
                index={index}
              />
            ))}
          </ol>
        ) : (
          <p className="text-muted-foreground">{t("graph.node.noParams")}</p>
        )}
      </section>
    </>
  )
}

const KINDS = new Set(["machining", "transport", "control"])

export function NodeDetail({ report, node, links, nodes, machines, onLinks }: NodeDetailProps) {
  const { t } = useT()
  const step = node.step
  const kind = step !== undefined && KINDS.has(step.kind) ? step.kind : "other"
  const after = links.filter((link) => link.after === node.id)
  const before = links.filter((link) => link.before === node.id)
  return (
    <div className="grid gap-4 text-sm">
      <header className="grid gap-1">
        <p className="eyebrow">{t("graph.node.eyebrow")}</p>
        <h2 className="flex flex-wrap items-baseline gap-x-2 text-subtitle">
          <span className="tabular-nums">{node.id}</span>
          <span lang="ru">{step?.name ?? node.blocked?.name}</span>
        </h2>
        {step !== undefined && (
          <p className="text-muted-foreground">
            {t(`graph.kind.${kind as "machining" | "transport" | "control" | "other"}`)}
          </p>
        )}
      </header>
      {node.blocked !== undefined && (
        <p className="inline-flex items-center gap-2 text-warning">
          <TriangleAlertIcon className="size-4" aria-hidden="true" />
          {t("graph.node.blocked")}
        </p>
      )}
      {step !== undefined && <StepFacts report={report} step={step} machines={machines} />}
      <div className="grid gap-4 border-t border-line pt-4">
        <LinkList
          title={t("graph.node.after")}
          links={after}
          other={(link) => link.before}
          nodes={nodes}
          onLinks={onLinks}
        />
        <LinkList
          title={t("graph.node.before")}
          links={before}
          other={(link) => link.after}
          nodes={nodes}
          onLinks={onLinks}
        />
        {after.length + before.length === 0 && (
          <p className="text-muted-foreground">{t("graph.node.none")}</p>
        )}
      </div>
    </div>
  )
}
