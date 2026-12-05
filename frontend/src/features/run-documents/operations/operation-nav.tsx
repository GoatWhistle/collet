"use client"

import { motion } from "motion/react"
import { useEffect, useRef } from "react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { EASE_OUT } from "../motion"
import type { OperationCardData } from "../report"

export interface OperationNavProps {
  readonly cards: readonly OperationCardData[]
  readonly selected: OperationCardData
  readonly onSelect: (number: string) => void
}

export function OperationNav({ cards, selected, onSelect }: OperationNavProps) {
  const { t } = useT()
  const list = useRef<HTMLOListElement>(null)
  const active = useRef<HTMLButtonElement>(null)
  const selectedKey = `${selected.number}-${selected.operation_id}`
  useEffect(() => {
    const container = list.current
    const button = active.current
    if (container === null || button === null || selectedKey === "") return
    if (container.scrollWidth <= container.clientWidth) return
    container.scrollTo({
      left: button.offsetLeft - container.clientWidth / 2 + button.clientWidth / 2,
      behavior: "smooth",
    })
  }, [selectedKey])
  return (
    <nav
      aria-label={t("documents.tabs.operations.full")}
      className="-mx-1 lg:sticky lg:top-[calc(var(--header-height)+1rem)] lg:mx-0"
    >
      <ol
        ref={list}
        className="flex gap-1 overflow-x-auto px-1 pb-1 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
      >
        {cards.map((card) => {
          const current = card === selected
          const transport = card.operation_id === "OP15"
          return (
            <li key={`${card.number}-${card.operation_id}`} className="shrink-0">
              <button
                ref={current ? active : undefined}
                type="button"
                aria-current={current ? "step" : undefined}
                onClick={() => onSelect(card.number)}
                className={cn(
                  "relative flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50 lg:h-auto lg:min-h-11 lg:py-2",
                  current ? "text-foreground" : "text-muted-foreground hover:bg-surface-2/70",
                  !current && !transport && "lg:text-foreground",
                )}
              >
                {current && (
                  <motion.span
                    layoutId="operation-nav"
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                    className="absolute inset-0 rounded-lg border border-line bg-surface-1 shadow-e1"
                    aria-hidden="true"
                  >
                    <span className="absolute inset-y-2.5 left-0 w-0.5 rounded-full bg-signal" />
                  </motion.span>
                )}
                <span className="relative text-muted-foreground tabular-nums">{card.number}</span>
                <span className="relative hidden min-w-0 flex-1 text-pretty lg:block">
                  {card.name}
                </span>
                <span className="relative hidden text-muted-foreground lg:block">
                  {card.machine_id}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
