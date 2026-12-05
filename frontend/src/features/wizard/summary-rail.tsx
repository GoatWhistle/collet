"use client"

import { BoxIcon, FileTextIcon, type LucideIcon, ServerIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useT } from "@/lib/i18n"
import type { Wizard } from "./use-wizard"

interface Chip {
  readonly step: number
  readonly icon: LucideIcon
  readonly text: string
}

export interface SummaryRailProps {
  readonly wizard: Wizard
  readonly locked: boolean
}

export function SummaryRail({ wizard, locked }: SummaryRailProps) {
  const { t } = useT()
  const chips: Chip[] = []
  if (wizard.part !== null && wizard.step > 0)
    chips.push({ step: 0, icon: BoxIcon, text: wizard.part.designation })
  if (wizard.ready[1] === true && wizard.step > 1)
    chips.push({
      step: 1,
      icon: FileTextIcon,
      text: wizard.useStored ? t("wizard.rail.taskStored") : (wizard.taskFile?.name ?? ""),
    })
  if (wizard.ready[2] === true && wizard.step > 2)
    chips.push({
      step: 2,
      icon: ServerIcon,
      text: t("wizard.rail.machines", { count: wizard.selected.length }),
    })

  return (
    <ul aria-label={t("wizard.rail.label")} className="flex flex-wrap gap-2 empty:hidden">
      <AnimatePresence initial={false} mode="popLayout">
        {chips.map((chip) => (
          <motion.li
            key={chip.step}
            layout
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0 max-w-full"
          >
            <button
              type="button"
              disabled={locked}
              onClick={() => wizard.go(chip.step)}
              className="flex h-9 max-w-full items-center gap-2 rounded-md border border-line-strong bg-surface-1 px-3 inset-shadow-bevel text-xs text-muted-foreground outline-none transition-colors hover:border-signal/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 max-md:h-11"
            >
              <chip.icon className="size-3.5 shrink-0 text-signal-ink" aria-hidden="true" />
              <span className="truncate">{chip.text}</span>
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}
