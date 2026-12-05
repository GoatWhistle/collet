"use client"

import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useEffect, useRef } from "react"
import { useT } from "@/lib/i18n"
import { EASE_OUT } from "../../motion"
import { elementNames } from "../elements"
import { QuietEmpty } from "../pending-documents"
import type { OperationCardData, RunReport } from "../report"
import { OperationNav } from "./operation-nav"
import { OperationSheet } from "./operation-sheet"

function shiftOf(key: string): number {
  if (key === "ArrowLeft" || key === "ArrowUp") return -1
  if (key === "ArrowRight" || key === "ArrowDown") return 1
  return 0
}

function ignored(event: KeyboardEvent): boolean {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return true
  const target = event.target instanceof HTMLElement ? event.target : null
  if (target?.closest("input, textarea, select, [role=menu]")) return true
  const sideways = event.key === "ArrowLeft" || event.key === "ArrowRight"
  return sideways && target?.closest("[role=tablist]") != null
}

function useOperationKeys(
  cards: readonly OperationCardData[],
  position: number,
  onSelect: (number: string) => void,
) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const card = cards[position + shiftOf(event.key)]
      if (shiftOf(event.key) === 0 || card === undefined || ignored(event)) return
      event.preventDefault()
      onSelect(card.number)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [cards, position, onSelect])
}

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
    const node = sheet.current
    const scroller = node?.closest("[data-document-scroll]")
    if (key === "" || node == null || scroller == null) return
    if (node.getBoundingClientRect().top < scroller.getBoundingClientRect().top)
      node.scrollIntoView({ block: "start", behavior: reduce === true ? "auto" : "smooth" })
  }, [key, reduce])
  const position = selected === undefined ? -1 : cards.indexOf(selected)
  useOperationKeys(cards, position, onSelect)
  if (selected === undefined) return <QuietEmpty text={t("documents.operations.empty")} />
  return (
    <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-[15rem_minmax(0,1fr)] @3xl:gap-6">
      <OperationNav cards={cards} selected={selected} onSelect={onSelect} />
      <div ref={sheet} className="min-w-0 scroll-mt-5">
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
              elements={elementNames(report)}
              onSelect={onSelect}
              onSketch={onSketch}
            />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
