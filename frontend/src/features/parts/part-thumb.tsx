"use client"

import { BoxIcon } from "lucide-react"
import { GeometryDrawing } from "@/components/drawing"
import { usePartGeometry } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { PartTile } from "./part-tile"
import type { Part } from "./part-types"

export interface PartThumbProps {
  readonly part: Part
  readonly webgl: boolean
  readonly flat: boolean
  readonly hot: boolean
  readonly delay: number
}

export function PartThumb({ part, webgl, flat, hot, delay }: PartThumbProps) {
  const { t } = useT()
  const geometry = usePartGeometry(webgl || flat ? part.part_id : null)
  if (!webgl && !flat) return null
  if (geometry.isError)
    return (
      <div className="grid size-full place-items-center text-muted-foreground">
        <BoxIcon className="size-6" aria-hidden="true" />
      </div>
    )
  if (geometry.data === undefined)
    return <div className="absolute inset-[22%] animate-pulse rounded-full bg-muted/40 blur-xl" />
  if (flat)
    return (
      <div className="absolute inset-0 p-1.5">
        <GeometryDrawing
          geometry={geometry.data}
          label={t("parts.scene", { name: part.designation })}
          dims={false}
        />
      </div>
    )
  return <PartTile geometry={geometry.data} hot={hot} dim={false} delay={delay} floor={false} />
}
