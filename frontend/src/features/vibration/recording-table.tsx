"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { RecordingRow, ROW_GRID } from "./recording-row"
import type { Comparison, Row } from "./use-comparison"

const SKELETON_ROWS = 6

export function RecordingTable({
  comparison,
  open,
  onToggle,
}: {
  readonly comparison: Comparison
  readonly open: string | null
  readonly onToggle: (id: string) => void
}) {
  const { t } = useT()
  const rows = (items: readonly Row[]) =>
    items.map((row) => (
      <RecordingRow
        key={row.id}
        row={row}
        open={row.id === open}
        onToggle={() => onToggle(row.id)}
      />
    ))
  return (
    <section aria-label={t("vibration.recordings")} className="panel overflow-hidden rounded-xl">
      <Header />
      <ul>{rows(comparison.same)}</ul>
      {comparison.other.length > 0 && (
        <>
          <h2 className="border-t border-line px-4 pt-8 pb-3 eyebrow md:px-6">
            {t("vibration.otherSensors")}
          </h2>
          <ul>{rows(comparison.other)}</ul>
        </>
      )}
    </section>
  )
}

function Header() {
  const { t } = useT()
  return (
    <div className={cn(ROW_GRID, "py-3 eyebrow max-md:hidden")} aria-hidden="true">
      <span>{t("vibration.columns.recording")}</span>
      <span>{t("vibration.columns.zone")}</span>
      <span>{t("vibration.columns.rms")}</span>
      <span>{t("vibration.columns.deviation")}</span>
      <span />
    </div>
  )
}

export function RecordingTableSkeleton({ count }: { readonly count: number }) {
  return (
    <div className="panel overflow-hidden rounded-xl">
      <Header />
      {Array.from({ length: count > 0 ? count : SKELETON_ROWS }, (_, index) => `row-${index}`).map(
        (slot) => (
          <div key={slot} className={cn(ROW_GRID, "min-h-14 border-t border-line py-3")}>
            <Skeleton className="col-span-full h-5 w-56 md:col-span-1" />
            <Skeleton className="h-5 w-10" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-2 w-full" />
            <span />
          </div>
        ),
      )}
    </div>
  )
}
