"use client"

import { CheckIcon } from "lucide-react"
import { motion } from "motion/react"
import type { useParts } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export type PartSummary = NonNullable<ReturnType<typeof useParts>["data"]>["parts"][number]

export interface PartCardProps {
  readonly part: PartSummary
  readonly selected: boolean
  readonly order: number
  readonly stagger: boolean
  readonly onSelect: () => void
}

export function PartCard({ part, selected, order, stagger, onSelect }: PartCardProps) {
  const { t } = useT()
  const [x = 0, y = 0, z = 0] = part.size_mm ?? []
  return (
    <motion.li
      layout
      initial={stagger ? { opacity: 0, y: 12 } : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.28,
        ease: [0.22, 1, 0.36, 1],
        delay: stagger ? 0.04 * order : 0,
      }}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={cn(
          "group relative grid min-h-24 w-full content-between gap-3 rounded-lg border border-line-strong bg-surface-1 inset-shadow-bevel shadow-e1 p-4 text-left outline-none",
          "transition-[border-color,background-color,box-shadow] duration-200",
          "hover:border-line-loud hover:bg-surface-2 focus-visible:ring-3 focus-visible:ring-ring/50",
          selected && "border-signal/70 bg-signal/5 shadow-glow",
        )}
      >
        <span className="flex items-start justify-between gap-2">
          <span className="font-mono text-sm font-medium tracking-tight">{part.designation}</span>
          <span
            className={cn(
              "grid size-5 place-items-center rounded-full border transition-all duration-200",
              selected ? "border-signal bg-signal text-signal-foreground" : "border-border",
            )}
          >
            <CheckIcon
              className={cn("size-3 transition-opacity", selected ? "opacity-100" : "opacity-0")}
              aria-hidden="true"
            />
          </span>
        </span>
        <span className="grid gap-0.5">
          <span className="line-clamp-2 text-sm text-muted-foreground">
            {part.source === "upload" ? t("wizard.part.uploaded") : (part.name ?? part.step_name)}
          </span>
          {part.size_mm !== null && (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {t("wizard.part.size", { x, y, z })}
            </span>
          )}
        </span>
      </button>
    </motion.li>
  )
}
