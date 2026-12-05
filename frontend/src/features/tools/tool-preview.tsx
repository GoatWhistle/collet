"use client"

import { Trash2Icon } from "lucide-react"
import { ModelImage } from "@/components/renders"
import { ConfirmDelete } from "@/components/states/confirm-delete"
import { Button } from "@/components/ui/button"
import type { CatalogResource } from "@/lib/api"
import { formatNumber, useT } from "@/lib/i18n"
import { type Family, shapeOf } from "./tool-family"
import { ToolTile } from "./tool-tile"

export interface ToolPreviewProps {
  readonly tool: CatalogResource
  readonly family: Family
  readonly webgl: boolean
  readonly flat: boolean
  readonly onDelete: () => void
}

function SizeLine({ tool }: { readonly tool: CatalogResource }) {
  const { t, locale } = useT()
  if (tool.diameter_mm === null) return null
  const diameter = formatNumber(locale, tool.diameter_mm, 2)
  return (
    <p className="text-sm text-muted-foreground tabular-nums">
      {tool.work_length_mm === null
        ? t("tools.diameter", { diameter })
        : t("tools.size", { diameter, length: formatNumber(locale, tool.work_length_mm, 1) })}
    </p>
  )
}

export function ToolPreview({ tool, family, webgl, flat, onDelete }: ToolPreviewProps) {
  const { t } = useT()
  const id = tool.resource_id
  const shape = shapeOf(tool, family)
  return (
    <section aria-label={t("tools.scene", { id })} className="panel overflow-hidden rounded-xl">
      <div className="relative aspect-[4/3] bg-[radial-gradient(ellipse_at_50%_60%,var(--color-muted),transparent_68%)] lg:aspect-square">
        {webgl ? (
          <ToolTile
            key={id}
            shape={shape}
            diameter={tool.diameter_mm}
            length={tool.work_length_mm}
            hot={false}
            dim={false}
            phase={0}
          />
        ) : (
          flat && <ModelImage name={`tool-${shape}`} className="p-10" />
        )}
      </div>
      <div className="flex items-start justify-between gap-3 border-t border-line px-5 py-4">
        <div className="grid min-w-0 gap-1">
          <h2 className="text-title">{id}</h2>
          <p className="text-pretty text-muted-foreground">{tool.description}</p>
          <SizeLine tool={tool} />
        </div>
        <ConfirmDelete name={id} onConfirm={onDelete}>
          <Button
            variant="ghost"
            size="icon-lg"
            className="-mr-2 shrink-0 text-muted-foreground hover:text-destructive"
            aria-label={t("tools.delete", { id })}
          >
            <Trash2Icon />
          </Button>
        </ConfirmDelete>
      </div>
    </section>
  )
}
