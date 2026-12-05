"use client"

import { TruckIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { StageData } from "./stages"

export interface RowProps {
  readonly stage: StageData
  readonly active: boolean
  readonly hovered: boolean
  readonly before?: string | null
  readonly onSelect: (index: number) => void
  readonly onHover: (index: number | null) => void
}

function Shell({
  stage,
  active,
  hovered,
  onSelect,
  onHover,
  className,
  children,
}: Omit<RowProps, "before"> & { readonly className?: string; readonly children: ReactNode }) {
  return (
    <button
      type="button"
      data-stage={stage.index}
      aria-current={active ? "step" : undefined}
      onClick={() => onSelect(stage.index)}
      onPointerEnter={() => onHover(stage.index)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(stage.index)}
      onBlur={() => onHover(null)}
      className={cn(
        "grid w-full grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-x-2 rounded-lg px-2.5 text-left outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50",
        "hover:bg-surface-3/70",
        hovered && !active && "bg-surface-3/50",
        active && "bg-signal/12 ring-1 ring-signal/40",
        className,
      )}
    >
      {children}
    </button>
  )
}

export function OperationRow(props: RowProps) {
  const { t } = useT()
  const { stage, before } = props
  return (
    <Shell {...props} className="py-2">
      <span className="text-sm text-muted-foreground tabular-nums">{stage.number}</span>
      <span className="flex items-baseline gap-3">
        <span className="min-w-0 flex-1 text-pretty">{stage.name}</span>
        {before != null && before !== stage.machineId && (
          <span className="shrink-0 text-sm text-muted-foreground line-through decoration-1">
            <span className="sr-only">{t("run.pipeline.before")}</span>
            {before}
          </span>
        )}
      </span>
    </Shell>
  )
}

export function MoveRow(props: RowProps) {
  const { t } = useT()
  const { stage } = props
  return (
    <Shell {...props} className="py-1.5 text-sm text-muted-foreground">
      <span className="tabular-nums">{stage.number}</span>
      <span className="inline-flex items-center gap-2">
        <TruckIcon className="size-3.5" aria-hidden="true" />
        <span className="sr-only">{t("documents.route.kind.transport")}</span>
        {stage.machineId}
      </span>
    </Shell>
  )
}

export function BlankRow(props: RowProps) {
  const { t } = useT()
  return (
    <Shell {...props} className="py-2">
      <span />
      <span>{t("run.pipeline.blank")}</span>
    </Shell>
  )
}
