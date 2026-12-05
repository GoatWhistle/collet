"use client"

import { motion } from "motion/react"
import { type KeyboardEvent, useRef } from "react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { EASE_OUT } from "./motion"
import { DOCUMENT_TABS, type DocumentTab, documentTabLabel, documentTabTitle } from "./tabs"

export interface DocumentTabsProps {
  readonly tab: DocumentTab
  readonly onSelect: (tab: DocumentTab) => void
}

export function DocumentTabs({ tab, onSelect }: DocumentTabsProps) {
  const { t } = useT()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const move = (event: KeyboardEvent, index: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const next = (index + step + DOCUMENT_TABS.length) % DOCUMENT_TABS.length
    const target = DOCUMENT_TABS[next]
    if (target === undefined) return
    onSelect(target)
    buttons.current[next]?.focus()
  }
  return (
    <div
      role="tablist"
      aria-label={t("run.tabs.docs")}
      className="flex max-w-full overflow-x-auto rounded-lg bg-surface-3 p-1 inset-shadow-bevel"
    >
      {DOCUMENT_TABS.map((item, index) => {
        const active = item === tab
        return (
          <button
            key={item}
            ref={(node) => {
              buttons.current[index] = node
            }}
            type="button"
            role="tab"
            id={`document-tab-${item}`}
            aria-selected={active}
            aria-controls="document-panel"
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(item)}
            onKeyDown={(event) => move(event, index)}
            className={cn(
              "relative h-9 shrink-0 rounded-md px-3.5 text-sm whitespace-nowrap outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="document-tab"
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="absolute inset-0 rounded-md bg-surface-1 shadow-e1"
                aria-hidden="true"
              />
            )}
            <span className="relative lg:hidden">{t(documentTabLabel[item])}</span>
            <span className="relative hidden lg:inline">{t(documentTabTitle[item])}</span>
          </button>
        )
      })}
    </div>
  )
}
