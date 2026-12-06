"use client"

import { PlayIcon, Trash2Icon } from "lucide-react"
import Link from "next/link"
import { ConfirmDelete } from "@/components/states/confirm-delete"
import { Button } from "@/components/ui/button"
import { formatDateTime, formatSize, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { PartThumb } from "./part-thumb"
import type { Part } from "./part-types"

export interface PartRowProps {
  readonly part: Part
  readonly lastRun: string | undefined
  readonly webgl: boolean
  readonly flat: boolean
  readonly hot: boolean
  readonly fresh: boolean
  readonly delay: number
  readonly onHover: (id: string | null) => void
  readonly onDelete: () => void
}

export function PartRow(props: PartRowProps) {
  const { part, lastRun, fresh, onHover, onDelete } = props
  const { t, locale } = useT()
  const id = part.part_id
  return (
    <article
      onPointerEnter={() => onHover(id)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(id)}
      onBlur={() => onHover(null)}
      className={cn(
        "group relative grid grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-4 px-3 py-2 transition-colors duration-(--duration-fast) hover:bg-surface-2 has-[a:focus-visible]:bg-surface-2 md:grid-cols-[6rem_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:px-4",
        fresh && "selected-signal",
      )}
    >
      <div className="relative h-16 overflow-hidden rounded-md bg-[radial-gradient(ellipse_at_50%_60%,var(--color-muted),transparent_72%)]">
        <PartThumb {...props} />
      </div>
      <div className="grid min-w-0 gap-0.5">
        <Link
          href={`/parts/${encodeURIComponent(id)}`}
          className="truncate text-lg font-medium tracking-tight outline-none after:absolute after:inset-0"
        >
          {part.designation}
        </Link>
        {part.name !== null && (
          <p className="truncate text-sm text-muted-foreground">{part.name}</p>
        )}
      </div>
      <p className="hidden text-sm text-muted-foreground tabular-nums md:block">
        {part.size_mm !== null && `${formatSize(locale, part.size_mm)} ${t("common.units.mm")}`}
      </p>
      <p className="hidden text-sm text-muted-foreground tabular-nums md:block">
        {lastRun !== undefined && formatDateTime(locale, lastRun)}
      </p>
      <div className="relative z-10 flex items-center gap-1">
        <Button
          asChild
          variant="ghost"
          size="icon-lg"
          className="text-signal-ink hover:bg-signal/12 hover:text-signal-ink"
        >
          <Link
            href={`/runs/new?part=${encodeURIComponent(id)}`}
            aria-label={t("parts.route")}
            title={t("parts.route")}
          >
            <PlayIcon />
          </Link>
        </Button>
        <ConfirmDelete name={part.designation} onConfirm={onDelete}>
          <Button
            variant="ghost"
            size="icon-lg"
            className="text-muted-foreground hover:text-destructive md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 touch:opacity-100"
            aria-label={t("parts.delete", { name: part.designation })}
          >
            <Trash2Icon />
          </Button>
        </ConfirmDelete>
      </div>
    </article>
  )
}
