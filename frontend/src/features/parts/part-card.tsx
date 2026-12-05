"use client"

import { BoxIcon, Trash2Icon } from "lucide-react"
import Link from "next/link"
import { GeometryDrawing } from "@/components/drawing"
import { ConfirmDelete } from "@/components/states/confirm-delete"
import { Button } from "@/components/ui/button"
import { usePartGeometry } from "@/lib/api"
import { formatSize, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { PartTile } from "./part-tile"
import type { Part } from "./part-types"

export interface PartCardProps {
  readonly part: Part
  readonly webgl: boolean
  readonly flat: boolean
  readonly hot: boolean
  readonly dim: boolean
  readonly fresh: boolean
  readonly delay: number
  readonly onHover: (id: string | null) => void
  readonly onDelete: () => void
}

function Tile({ part, webgl, flat, hot, dim, delay }: PartCardProps) {
  const { t } = useT()
  const geometry = usePartGeometry(webgl || flat ? part.part_id : null)
  if (!webgl && !flat) return null
  if (geometry.isError)
    return (
      <div className="grid size-full place-items-center text-muted-foreground">
        <BoxIcon className="size-10" aria-hidden="true" />
      </div>
    )
  if (geometry.data === undefined)
    return <div className="absolute inset-[22%] animate-pulse rounded-full bg-muted/40 blur-2xl" />
  if (flat)
    return (
      <div
        className={cn(
          "absolute inset-0 px-8 pt-8 pb-4 transition-[scale] duration-300",
          hot && "scale-[1.03]",
        )}
      >
        <GeometryDrawing
          geometry={geometry.data}
          label={t("parts.scene", { name: part.designation })}
          dims={false}
        />
      </div>
    )
  return <PartTile geometry={geometry.data} hot={hot} dim={dim} delay={delay} />
}

export function PartCard(props: PartCardProps) {
  const { part, fresh, dim, onHover, onDelete } = props
  const { t, locale } = useT()
  const id = part.part_id
  return (
    <article
      onPointerEnter={() => onHover(id)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(id)}
      onBlur={() => onHover(null)}
      className={cn(
        "group relative overflow-hidden rounded-lg panel transition-[border-color,background-color,box-shadow,opacity] duration-300",
        "hover:border-signal/45 hover:shadow-e3 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring",
        fresh && "border-signal ring-2 ring-signal/40",
        dim && "opacity-80",
      )}
    >
      <div className="relative aspect-[4/3] bg-[radial-gradient(ellipse_at_50%_65%,var(--color-muted),transparent_70%)]">
        <Tile {...props} />
      </div>
      <div className="flex items-end justify-between gap-3 px-5 pt-1 pb-4">
        <div className="grid min-w-0 gap-0.5">
          <Link
            href={`/parts/${encodeURIComponent(id)}`}
            className="truncate text-xl font-medium tracking-tight outline-none after:absolute after:inset-0"
          >
            {part.designation}
          </Link>
          {part.name !== null && (
            <p className="truncate text-sm text-muted-foreground">{part.name}</p>
          )}
          {part.size_mm !== null && (
            <p className="text-xs text-muted-foreground/80">
              {formatSize(locale, part.size_mm)} {t("common.units.mm")}
            </p>
          )}
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-1">
          <ConfirmDelete name={part.designation} onConfirm={onDelete}>
            <Button
              variant="ghost"
              size="icon-lg"
              className="size-11 text-muted-foreground hover:text-destructive md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
              aria-label={t("parts.delete", { name: part.designation })}
            >
              <Trash2Icon />
            </Button>
          </ConfirmDelete>
        </div>
      </div>
    </article>
  )
}
