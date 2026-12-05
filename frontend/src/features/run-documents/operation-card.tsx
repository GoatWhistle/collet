"use client"

import { ChevronDownIcon, ImageIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useId } from "react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { Code } from "./chips"
import { ControlTable } from "./control-table"
import { EASE_OUT, rise } from "./motion"
import type { OperationCardData } from "./report"
import { TransitionItem } from "./transition-item"

export interface OperationCardProps {
  readonly card: OperationCardData
  readonly index: number
  readonly open: boolean
  readonly onToggle: () => void
}

export function OperationCard({ card, index, open, onToggle }: OperationCardProps) {
  const { t } = useT()
  const bodyId = useId()
  return (
    <motion.li
      {...rise(index)}
      className={cn(
        "rounded-xl border transition-[background-color,border-color,box-shadow] duration-200",
        open
          ? "border-line bg-surface-1 inset-shadow-bevel shadow-e2"
          : "border-transparent hover:bg-surface-2/50",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={bodyId}
        className="flex min-h-14 w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-5"
      >
        <span className="w-8 shrink-0 font-mono text-xs text-muted-foreground">{card.number}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-pretty">{card.name}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <Code>{card.machine_id}</Code>
            <span>{t("documents.operations.transitions", { count: card.transitions.length })}</span>
            {card.sketch !== null && (
              <span className="inline-flex items-center gap-1">
                <ImageIcon className="size-3.5" aria-hidden="true" />
                {t("documents.operations.sketch", { code: card.sketch })}
              </span>
            )}
          </span>
        </span>
        <ChevronDownIcon
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={bodyId}
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1, transition: { duration: 0.26, ease: EASE_OUT } }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.18, ease: EASE_OUT } }}
            className="overflow-hidden"
          >
            <div className="space-y-7 px-4 pt-2 pb-6 sm:px-5 sm:pl-[4.25rem]">
              <p className="text-sm">
                <span className="mr-2 text-xs text-muted-foreground">
                  {t("documents.operations.setup")}
                </span>
                {card.setup}
              </p>
              <ol className="space-y-7">
                {card.transitions.map((transition) => (
                  <TransitionItem key={transition.transition_id} transition={transition} />
                ))}
              </ol>
              {card.controls.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    {t("documents.operations.controls")}
                  </p>
                  <ControlTable rows={card.controls} label={t("documents.operations.controls")} />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}
