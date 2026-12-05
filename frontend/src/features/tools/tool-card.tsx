"use client"

import { Trash2Icon } from "lucide-react"
import { ModelImage } from "@/components/renders"
import { ConfirmDelete } from "@/components/states/confirm-delete"
import { Button } from "@/components/ui/button"
import type { CatalogResource } from "@/lib/api"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { Family } from "./tool-family"
import { shapeOf } from "./tool-family"
import { ToolTile } from "./tool-tile"

export interface ToolCardProps {
  readonly tool: CatalogResource
  readonly family: Family
  readonly index: number
  readonly webgl: boolean
  readonly flat: boolean
  readonly hot: boolean
  readonly dim: boolean
  readonly fresh: boolean
  readonly onHover: (id: string | null) => void
  readonly onDelete: () => void
}

function SizeLine({ tool }: { readonly tool: CatalogResource }) {
  const { t, locale } = useT()
  if (tool.diameter_mm === null) return null
  const diameter = formatNumber(locale, tool.diameter_mm, 2)
  return (
    <p className="text-xs text-muted-foreground/80">
      {tool.work_length_mm === null
        ? t("tools.diameter", { diameter })
        : t("tools.size", { diameter, length: formatNumber(locale, tool.work_length_mm, 1) })}
    </p>
  )
}

export function ToolCard({
  tool,
  family,
  index,
  webgl,
  flat,
  hot,
  dim,
  fresh,
  onHover,
  onDelete,
}: ToolCardProps) {
  const { t } = useT()
  const id = tool.resource_id
  return (
    <article
      onPointerEnter={() => onHover(id)}
      onPointerLeave={() => onHover(null)}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-lg panel transition-[border-color,background-color,box-shadow,opacity] duration-300",
        "hover:border-signal/45 hover:shadow-e3",
        fresh && "border-signal ring-2 ring-signal/40",
        dim && "opacity-80",
      )}
    >
      <div className="relative aspect-square bg-[radial-gradient(ellipse_at_50%_60%,var(--color-muted),transparent_68%)]">
        {webgl ? (
          <ToolTile
            shape={shapeOf(tool, family)}
            diameter={tool.diameter_mm}
            length={tool.work_length_mm}
            hot={hot || fresh}
            dim={dim}
            phase={index}
          />
        ) : (
          flat && (
            <ModelImage
              name={`tool-${shapeOf(tool, family)}`}
              className={cn("p-6 transition-[scale] duration-300", hot && "scale-[1.04]")}
            />
          )
        )}
      </div>
      <div className="flex flex-1 items-start justify-between gap-2 px-4 pt-1 pb-3">
        <div className="grid min-w-0 gap-0.5">
          <h3 className="text-base font-medium">{id}</h3>
          <p className="line-clamp-2 text-sm text-muted-foreground">{tool.description}</p>
          <SizeLine tool={tool} />
        </div>
        <ConfirmDelete name={id} onConfirm={onDelete}>
          <Button
            variant="ghost"
            size="icon-lg"
            className="-mr-2 size-11 shrink-0 text-muted-foreground hover:text-destructive md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
            aria-label={t("tools.delete", { id })}
          >
            <Trash2Icon />
          </Button>
        </ConfirmDelete>
      </div>
    </article>
  )
}
