"use client"

import { motion } from "motion/react"
import { cn } from "@/lib/utils"

export interface RunTab {
  readonly id: string
  readonly label: string
}

export interface RunTabsProps {
  readonly tabs: readonly RunTab[]
  readonly active: string
  readonly label: string
  readonly onChange: (id: string) => void
}

export function RunTabs({ tabs, active, label, onChange }: RunTabsProps) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex overflow-x-auto px-3 [scrollbar-width:none] sm:gap-1 md:px-6"
    >
      {tabs.map((tab) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative h-11 shrink-0 rounded-lg px-2 text-sm transition-colors sm:px-3.5 sm:text-base",
              selected ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {selected && (
              <motion.span
                layoutId="run-tab"
                className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-signal"
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
