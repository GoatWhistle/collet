"use client"

import { TruckIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { StageData } from "./stages"

export interface RowProps {
  readonly stage: StageData
  readonly active: boolean
  readonly before?: string | null
  readonly onSelect: (index: number) => void
}

function Shell({
  stage,
  active,
  onSelect,
  className,
  children,
}: Omit<RowProps, "before"> & { readonly className?: string; readonly children: ReactNode }) {
  return (
    <button
      type="button"
      data-stage={stage.index}
      aria-current={active ? "step" : undefined}
      onClick={() => onSelect(stage.index)}
      className={cn(
        "grid w-full grid-cols-[2.5rem_minmax(0,1fr)] content-center items-baseline gap-x-2 rounded-lg px-2.5 text-left outline-none touch:min-h-11 transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50",
        "hover:bg-surface-3/70",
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
          <span className="shrink-0 text-sm text-muted-foreground">
            {t("run.pipeline.before", { machine: before })}
          </span>
        )}
      </span>
    </Shell>
  )
}

export function MoveRow(props: RowProps & { readonly to: string | null }) {
  const { t } = useT()
  const { stage, to } = props
  return (
    <Shell {...props} className="py-1.5 text-sm text-muted-foreground">
      <span className="tabular-nums">{stage.number}</span>
      <span className="inline-flex items-center gap-2" title={stage.machineId ?? undefined}>
        <TruckIcon className="size-3.5 shrink-0" aria-hidden="true" />
        {to === null ? stage.machineId : t("run.pipeline.move", { machine: to })}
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
