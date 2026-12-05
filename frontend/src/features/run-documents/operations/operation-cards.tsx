"use client"

import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useEffect, useRef } from "react"
import { useT } from "@/lib/i18n"
import { EASE_OUT } from "../motion"
import { QuietEmpty } from "../pending-documents"
import type { RunReport } from "../report"
import { OperationNav } from "./operation-nav"
import { OperationSheet } from "./operation-sheet"

export interface OperationCardsProps {
  readonly report: RunReport
  readonly focus: string | null
  readonly onSelect: (number: string) => void
  readonly onSketch: () => void
}

export function OperationCards({ report, focus, onSelect, onSketch }: OperationCardsProps) {
  const { t } = useT()
  const reduce = useReducedMotion()
  const sheet = useRef<HTMLDivElement>(null)
  const cards = report.cards
  const selected =
    cards.find((card) => card.number === focus) ??
    cards.find((card) => card.operation_id === focus) ??
    cards[0]
  const key = selected === undefined ? "" : `${selected.number}-${selected.operation_id}`
  useEffect(() => {
    if (key === "") return
    const node = sheet.current
    if (node !== null && node.getBoundingClientRect().top < 0)
      node.scrollIntoView({ block: "start", behavior: reduce === true ? "auto" : "smooth" })
  }, [key, reduce])
  if (selected === undefined) return <QuietEmpty text={t("documents.operations.empty")} />
  const position = cards.indexOf(selected)
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-8">
      <OperationNav cards={cards} selected={selected} onSelect={onSelect} />
      <div ref={sheet} className="min-w-0 scroll-mt-[calc(var(--header-height)+1rem)]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_OUT } }}
            exit={{ opacity: 0, transition: { duration: 0.1, ease: EASE_OUT } }}
          >
            <OperationSheet
              card={selected}
              previous={cards[position - 1]}
              next={cards[position + 1]}
              onSelect={onSelect}
              onSketch={onSketch}
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
