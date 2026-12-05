"use client"

import { ChevronLeftIcon, ChevronRightIcon, ImageIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"
import { ControlTable } from "../control/control-table"
import type { OperationCardData } from "../report"
import { TransitionItem } from "./transition-item"

export interface OperationSheetProps {
  readonly card: OperationCardData
  readonly previous: OperationCardData | undefined
  readonly next: OperationCardData | undefined
  readonly onSelect: (number: string) => void
  readonly onSketch: () => void
}

function Step({
  card,
  direction,
  onSelect,
}: {
  readonly card: OperationCardData | undefined
  readonly direction: "previous" | "next"
  readonly onSelect: (number: string) => void
}) {
  const { t } = useT()
  if (card === undefined) return <span />
  const Icon = direction === "previous" ? ChevronLeftIcon : ChevronRightIcon
  return (
    <Button
      variant="ghost"
      className="min-w-0 max-w-[48%] text-muted-foreground"
      aria-label={t(`documents.operations.${direction}`, { number: card.number })}
      onClick={() => onSelect(card.number)}
    >
      {direction === "previous" && <Icon aria-hidden="true" />}
      <span className="tabular-nums">{card.number}</span>
      <span className="hidden truncate sm:inline">{card.name}</span>
      {direction === "next" && <Icon aria-hidden="true" />}
    </Button>
  )
}

export function OperationSheet({ card, previous, next, onSelect, onSketch }: OperationSheetProps) {
  const { t } = useT()
  return (
    <article className="rounded-xl border border-line bg-surface-1 shadow-e1">
      <header className="flex flex-wrap items-start gap-x-4 gap-y-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="min-w-0 flex-1 basis-60">
          <h3 className="flex items-baseline gap-3">
            <span className="text-muted-foreground tabular-nums">{card.number}</span>
            <span className="text-title text-pretty">{card.name}</span>
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{card.machine_id}</p>
        </div>
        {card.sketch !== null && (
          <Button variant="outline" size="sm" onClick={onSketch}>
            <ImageIcon data-icon="inline-start" aria-hidden="true" />
            {t("documents.operations.sketch", { code: card.sketch })}
          </Button>
        )}
      </header>
      <div className="space-y-8 px-5 py-6 sm:px-6">
        <p className="grid gap-1 text-sm sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-4">
          <span className="text-muted-foreground">{t("documents.operations.setup")}</span>
          <span className="text-pretty">{card.setup}</span>
        </p>
        {card.transitions.length > 0 && (
          <ol className="relative space-y-6">
            {card.transitions.length > 1 && (
              <span
                aria-hidden="true"
                className="absolute top-8 bottom-8 left-4 w-px -translate-x-1/2 bg-line"
              />
            )}
            {card.transitions.map((transition, index) => (
              <TransitionItem
                key={transition.transition_id}
                transition={transition}
                index={index}
              />
            ))}
          </ol>
        )}
        {card.controls.length > 0 && (
          <section className="space-y-3">
            <h4 className="text-sm text-muted-foreground">{t("documents.operations.controls")}</h4>
            <ControlTable rows={card.controls} label={t("documents.operations.controls")} />
          </section>
        )}
      </div>
      {(previous !== undefined || next !== undefined) && (
        <footer className="flex items-center justify-between gap-2 border-t border-line px-2 py-2">
          <Step card={previous} direction="previous" onSelect={onSelect} />
          <Step card={next} direction="next" onSelect={onSelect} />
        </footer>
      )}
    </article>
  )
}
