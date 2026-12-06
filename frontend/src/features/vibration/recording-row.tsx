"use client"

import { ChevronDownIcon, FileUpIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { AnalysisView } from "./analysis-view"
import { DeviationCell, RmsCell, ZoneCell } from "./recording-cells"
import { recordingName } from "./recording-name"
import type { Row } from "./use-comparison"

const EASE = [0.22, 1, 0.36, 1] as const

export const ROW_GRID =
  "grid grid-cols-[auto_auto_minmax(0,1fr)_1.25rem] items-center gap-x-6 gap-y-2 px-4 md:grid-cols-[minmax(0,1fr)_5rem_7rem_minmax(10rem,16rem)_1.25rem] md:px-6"

export function RecordingRow({
  row,
  open,
  onToggle,
}: {
  readonly row: Row
  readonly open: boolean
  readonly onToggle: () => void
}) {
  const detail = `vibration-detail-${row.id}`
  return (
    <li className="border-t border-line">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={detail}
        className={cn(
          ROW_GRID,
          "min-h-14 w-full py-3 text-left transition-colors duration-(--duration-fast) hover:bg-surface-2",
          open && "bg-surface-2",
        )}
      >
        <span className="col-span-full flex min-w-0 items-center gap-2 text-pretty [overflow-wrap:anywhere] md:col-span-1">
          {row.uploaded && (
            <FileUpIcon className="size-4 shrink-0 text-signal-ink" aria-hidden="true" />
          )}
          {recordingName(row.name)}
        </span>
        <ZoneCell summary={row.summary} failed={row.error !== null} />
        <RmsCell summary={row.summary} />
        <DeviationCell deviation={row.deviation} />
        <ChevronDownIcon
          className={cn(
            "size-4 text-muted-foreground transition-transform duration-(--duration-fast)",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={detail}
            className="overflow-hidden bg-surface-2"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1, transition: { duration: 0.26, ease: EASE } }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.18, ease: EASE } }}
          >
            <div className="px-4 pt-3 pb-8 md:px-6">
              <Detail row={row} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}

function Detail({ row }: { readonly row: Row }) {
  if (row.error !== null && row.analysis === null)
    return <ErrorState error={row.error} onRetry={row.retry} compact />
  if (row.analysis === null) return <Skeleton className="h-72 w-full rounded-lg" />
  return <AnalysisView analysis={row.analysis} kind={row.kind} />
}
