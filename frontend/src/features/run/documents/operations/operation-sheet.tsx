"use client"

import { ChevronLeftIcon, ChevronRightIcon, ImageIcon, PinIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"
import { ControlTable } from "../control/control-table"
import type { OperationCardData } from "../report"
import { TransitionItem } from "./transition-item"

export interface OperationSheetProps {
  readonly card: OperationCardData
  readonly previous: OperationCardData | undefined
  readonly next: OperationCardData | undefined
  readonly elements: ReadonlyMap<string, string>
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
      className="h-10 max-w-[48%] min-w-0 text-muted-foreground"
      aria-label={t(`documents.operations.${direction}`, { number: card.number })}
      onClick={() => onSelect(card.number)}
    >
      {direction === "previous" && <Icon aria-hidden="true" />}
      <span className="tabular-nums">{card.number}</span>
      <span className="hidden truncate @xl:inline">{card.name}</span>
      {direction === "next" && <Icon aria-hidden="true" />}
    </Button>
  )
}

export function OperationSheet(props: OperationSheetProps) {
  const { card, previous, next, elements, onSelect, onSketch } = props
  const { t } = useT()
  return (
    <article className="rounded-xl border border-line bg-surface-1">
      <header className="flex flex-wrap items-start gap-x-4 gap-y-3 border-b border-line px-5 py-4">
        <div className="min-w-0 flex-1 basis-60">
          <h3 className="flex items-baseline gap-3">
            <span className="text-muted-foreground tabular-nums">{card.number}</span>
            <span className="text-title text-pretty">{card.name}</span>
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{card.machine_id}</p>
        </div>
        <div className="flex items-center gap-1">
          {card.sketch !== null && (
            <Button variant="outline" className="mr-2" onClick={onSketch}>
              <ImageIcon data-icon="inline-start" aria-hidden="true" />
              {card.sketch}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-lg"
            disabled={previous === undefined}
            aria-label={t("documents.operations.previous", { number: previous?.number ?? "" })}
            onClick={() => previous !== undefined && onSelect(previous.number)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-lg"
            disabled={next === undefined}
            aria-label={t("documents.operations.next", { number: next?.number ?? "" })}
            onClick={() => next !== undefined && onSelect(next.number)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </header>
      <div className="grid gap-7 px-5 py-5">
        {card.setup !== "" && (
          <p className="flex gap-2 text-sm text-pretty">
            <PinIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            {card.setup}
          </p>
        )}
        {card.transitions.length > 0 && (
          <ol className="relative grid gap-5">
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
          <div className="border-t border-line pt-5">
            <ControlTable
              rows={card.controls}
              label={t("documents.operations.controls")}
              elements={elements}
            />
          </div>
        )}
      </div>
      {(previous !== undefined || next !== undefined) && (
        <footer className="flex items-center justify-between gap-2 border-t border-line p-2">
          <Step card={previous} direction="previous" onSelect={onSelect} />
          <Step card={next} direction="next" onSelect={onSelect} />
        </footer>
      )}
    </article>
  )
}
