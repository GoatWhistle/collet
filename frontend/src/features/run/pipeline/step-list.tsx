"use client"

import { TriangleAlertIcon } from "lucide-react"
import { useEffect, useRef } from "react"
import { type MessageKey, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { StageData } from "./stages"

const RISK: Record<string, { readonly color: string; readonly key: MessageKey }> = {
  medium: { color: "text-warning", key: "run.level.medium" },
  high: { color: "text-danger", key: "run.level.high" },
}

export interface StepListProps {
  readonly stages: readonly StageData[]
  readonly risks: Readonly<Record<string, string>>
  readonly focus: number | null
  readonly hovered: number | null
  readonly onSelect: (index: number) => void
  readonly onHover: (index: number | null) => void
}

function Meta({
  stage,
  risks,
}: {
  readonly stage: StageData
  readonly risks: StepListProps["risks"]
}) {
  const { t } = useT()
  if (stage.kind === "blocked")
    return (
      <span className="inline-flex items-center gap-1.5 text-warning">
        <TriangleAlertIcon className="size-3.5" aria-hidden="true" />
        {t("run.pipeline.blocked")}
      </span>
    )
  if (stage.kind === "blank") return <span>{t("run.pipeline.start")}</span>
  const risk = stage.machineId === null ? undefined : RISK[risks[stage.machineId] ?? ""]
  return (
    <span className="flex items-center gap-2">
      <span className="font-mono">{stage.machineId}</span>
      {risk !== undefined && (
        <span className={cn("inline-flex items-center gap-1", risk.color)}>
          <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
          {t("run.pipeline.risk", { level: t(risk.key).toLowerCase() })}
        </span>
      )}
    </span>
  )
}

export function StepList({ stages, risks, focus, hovered, onSelect, onHover }: StepListProps) {
  const { t } = useT()
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (focus === null) return
    list.current?.children.item(focus)?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [focus])
  return (
    <nav aria-label={t("run.pipeline.steps")} className="min-h-0">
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
                <span className="pt-px font-mono text-sm text-muted-foreground">
                  {stage.kind === "blank" ? "" : stage.number}
                </span>
                <span className="grid gap-0.5">
                  <span className="text-pretty">
                    {stage.kind === "blank" ? t("run.pipeline.blank") : stage.name}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    <Meta stage={stage} risks={risks} />
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
