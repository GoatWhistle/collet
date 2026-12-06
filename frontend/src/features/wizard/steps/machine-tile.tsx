"use client"

import { CheckIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { machineKind } from "@/components/three"
import { Slider } from "@/components/ui/slider"
import type { CatalogMachine } from "@/lib/api"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const EASE = [0.22, 1, 0.36, 1] as const

export interface MachineTileProps {
  readonly machine: CatalogMachine
  readonly selected: boolean
  readonly load: number
  readonly order: number
  readonly stagger: boolean
  readonly onToggle: () => void
  readonly onLoad: (value: number) => void
  readonly onFocus: (id: string | null) => void
}

export function MachineTile({
  machine,
  selected,
  load,
  order,
  stagger,
  onToggle,
  onLoad,
  onFocus,
}: MachineTileProps) {
  const { t, locale } = useT()
  const kind = machineKind(machine)
  const enter = () => onFocus(machine.machine_id)
  const leave = () => onFocus(null)
  return (
    <motion.li
      layout
      initial={stagger ? { opacity: 0, y: 12 } : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: EASE, delay: stagger ? 0.04 * order : 0 }}
      onPointerEnter={enter}
      onPointerLeave={leave}
      className={cn(
        "grid overflow-hidden rounded-lg border border-line-strong bg-surface-1 inset-shadow-bevel shadow-e1",
        "transition-[border-color,background-color,box-shadow] duration-200 hover:border-line-loud",
        selected && "border-signal/70 bg-signal/5 shadow-glow",
      )}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onToggle}
        onFocus={enter}
        onBlur={leave}
        className={cn(
          "grid min-h-20 w-full content-between gap-2 p-3.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
          !selected && "text-muted-foreground",
        )}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium tracking-tight text-foreground">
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
      <AnimatePresence initial={false}>
        {selected && (
          <motion.div
            key="load"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.16 } }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <div className="grid gap-2 px-3.5 pb-3.5">
              <span className="text-xs text-muted-foreground tabular-nums">
                {t("wizard.machines.load", { value: formatNumber(locale, load, 0) })}
              </span>
              <Slider
                value={[load]}
                min={0}
                max={100}
                step={5}
                aria-label={t("wizard.machines.loadLabel", { machine: machine.machine_id })}
                onValueChange={(value) => onLoad(value[0] ?? load)}
                className="py-2"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}
