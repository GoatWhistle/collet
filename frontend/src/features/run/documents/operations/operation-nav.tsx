"use client"

import { motion } from "motion/react"
import { useEffect, useRef } from "react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { EASE_OUT } from "../../motion"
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
      className="-mx-1 @3xl:sticky @3xl:top-0 @3xl:mx-0 @3xl:self-start"
    >
      <ol
        ref={list}
        data-scroll-x
        className="flex gap-1 overflow-x-auto px-1 pb-1 @3xl:flex-col @3xl:overflow-visible @3xl:px-0 @3xl:pb-0"
      >
        {cards.map((card) => {
          const current = card === selected
          return (
            <li key={`${card.number}-${card.operation_id}`} className="shrink-0">
              <button
                ref={current ? active : undefined}
                type="button"
                aria-current={current ? "step" : undefined}
                title={card.name}
                onClick={() => onSelect(card.number)}
                className={cn(
                  "relative flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50 @3xl:h-auto @3xl:min-h-11 @3xl:py-2",
                  current
                    ? "text-foreground"
                    : "text-muted-foreground hover:bg-surface-2/70 hover:text-foreground",
                )}
              >
                {current && (
                  <motion.span
                    layoutId="document-operation"
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                    className="absolute inset-0 rounded-lg bg-signal/12 ring-1 ring-signal/40"
                    aria-hidden="true"
                  />
                )}
                <span className="relative tabular-nums">{card.number}</span>
                <span className="relative hidden min-w-0 flex-1 text-pretty @3xl:block">
                  {card.name}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
