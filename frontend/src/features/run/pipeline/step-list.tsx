"use client"

import { ArrowRightIcon, TriangleAlertIcon } from "lucide-react"
import { useEffect, useRef } from "react"
import { ChangesSummary, type RunChanges } from "@/features/run-changes"
import type { RunReport } from "@/lib/api"
import { formatPercent, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { StageData } from "./stages"

const RISK_COLOR: Record<string, string> = { medium: "text-warning", high: "text-danger" }

type Risk = RunReport["forecast"]["risks"][number]

export interface StepListProps {
  readonly stages: readonly StageData[]
  readonly risks: ReadonlyMap<string, Risk>
  readonly changes: RunChanges | null
  readonly focus: number | null
  readonly hovered: number | null
  readonly onSelect: (index: number) => void
  readonly onHover: (index: number | null) => void
}

function Before({ machine }: { readonly machine: string | null | undefined }) {
  if (machine === undefined) return null
  return (
    <span className="inline-flex items-center gap-1">
      <span className="line-through decoration-1">{machine ?? "—"}</span>
      <ArrowRightIcon className="size-3.5" aria-hidden="true" />
    </span>
  )
}

function Meta({
  stage,
  risks,
  changes,
}: {
  readonly stage: StageData
  readonly risks: StepListProps["risks"]
  readonly changes: RunChanges | null
}) {
  const { t, locale } = useT()
  const before = changes?.before.get(stage.operationId)
  if (stage.kind === "blocked")
    return (
      <span className="flex items-center gap-2">
        <Before machine={before} />
        <span className="inline-flex items-center gap-1.5 text-warning">
          <TriangleAlertIcon className="size-3.5" aria-hidden="true" />
          {t("run.pipeline.blocked")}
        </span>
      </span>
    )
  const risk = stage.machineId === null ? undefined : risks.get(stage.machineId)
  const color = risk === undefined ? undefined : RISK_COLOR[risk.level]
  return (
    <span className="flex items-center gap-2">
      <Before machine={before} />
      <span className={cn(before !== undefined && "text-foreground")}>{stage.machineId}</span>
      {risk !== undefined && color !== undefined && (
        <span className={cn("inline-flex items-center gap-1 tabular-nums", color)}>
          <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
          {formatPercent(locale, risk.probability)}
        </span>
      )}
    </span>
  )
}

export function StepList({
  stages,
  risks,
  changes,
  focus,
  hovered,
  onSelect,
  onHover,
}: StepListProps) {
  const { t } = useT()
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (focus === null) return
    list.current?.children.item(focus)?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [focus])
  return (
    <nav aria-label={t("run.pipeline.steps")} className="min-h-0">
      {changes !== null && <ChangesSummary changes={changes} />}
      <ol ref={list} className="grid gap-0.5 p-2">
        {stages.map((stage) => {
          const active = focus === stage.index
          return (
            <li key={stage.key}>
              <button
                type="button"
                aria-current={active ? "step" : undefined}
                onClick={() => onSelect(stage.index)}
                onPointerEnter={() => onHover(stage.index)}
                onPointerLeave={() => onHover(null)}
                onFocus={() => onHover(stage.index)}
                onBlur={() => onHover(null)}
                className={cn(
                  "grid w-full grid-cols-[2.5rem_minmax(0,1fr)] gap-x-2 rounded-lg px-2.5 py-2 text-left transition-colors duration-150",
                  "hover:bg-surface-3/70",
                  hovered === stage.index && !active && "bg-surface-3/50",
                  active && "bg-signal/12 ring-1 ring-signal/40",
                )}
              >
                <span className="pt-px text-sm text-muted-foreground tabular-nums">
                  {stage.kind === "blank" ? "" : stage.number}
                </span>
                <span className="grid gap-0.5">
                  <span className="text-pretty">
                    {stage.kind === "blank" ? t("run.pipeline.blank") : stage.name}
                  </span>
                  {stage.kind !== "blank" && (
                    <span className="text-sm text-muted-foreground">
                      <Meta stage={stage} risks={risks} changes={changes} />
                    </span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
