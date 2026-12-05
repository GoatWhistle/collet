"use client"

import { CheckIcon } from "lucide-react"
import { motion } from "motion/react"
import { machineKind } from "@/components/three"
import type { CatalogMachine } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface MachineTileProps {
  readonly machine: CatalogMachine
  readonly selected: boolean
  readonly order: number
  readonly stagger: boolean
  readonly onToggle: () => void
  readonly onFocus: (id: string | null) => void
}

export function MachineTile({
  machine,
  selected,
  order,
  stagger,
  onToggle,
  onFocus,
}: MachineTileProps) {
  const { t } = useT()
  const kind = machineKind(machine)
  const enter = () => onFocus(machine.machine_id)
  const leave = () => onFocus(null)
  return (
    <motion.li
      layout
      initial={stagger ? { opacity: 0, y: 12 } : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1], delay: stagger ? 0.04 * order : 0 }}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onToggle}
        onPointerEnter={enter}
        onPointerLeave={leave}
        onFocus={enter}
        onBlur={leave}
        className={cn(
          "grid min-h-20 w-full content-between gap-2 rounded-lg border border-line-strong bg-surface-1 inset-shadow-bevel shadow-e1 p-3.5 text-left outline-none",
          "transition-[border-color,background-color,box-shadow,opacity] duration-200",
          "hover:border-line-loud focus-visible:ring-3 focus-visible:ring-ring/50",
          selected ? "border-signal/70 bg-signal/5 shadow-glow" : "text-muted-foreground",
        )}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="font-mono text-sm font-medium tracking-tight text-foreground">
            {machine.machine_id}
          </span>
          <span
            className={cn(
              "grid size-5 place-items-center rounded-md border transition-all duration-200",
              selected ? "border-signal bg-signal text-signal-foreground" : "border-border",
            )}
          >
            <CheckIcon
              className={cn("size-3 transition-opacity", selected ? "opacity-100" : "opacity-0")}
              aria-hidden="true"
            />
          </span>
        </span>
        <span className="flex items-baseline justify-between gap-2 text-xs">
          <span className="truncate text-muted-foreground">
            {t(`wizard.machines.kind.${kind}`)}
          </span>
          {!machine.available && (
            <span className="shrink-0 text-muted-foreground/80">{t("wizard.machines.off")}</span>
          )}
        </span>
      </button>
    </motion.li>
  )
}
