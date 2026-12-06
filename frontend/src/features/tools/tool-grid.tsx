"use client"

import { type KeyboardEvent, useRef, useState } from "react"
import { ModelImage } from "@/components/renders"
import type { CatalogResource } from "@/lib/api"
import { cn } from "@/lib/utils"
import { type Family, shapeOf } from "./tool-family"
import { ToolTile } from "./tool-tile"

export interface ToolGridProps {
  readonly tools: readonly CatalogResource[]
  readonly families: ReadonlyMap<string, Family>
  readonly selected: string | null
  readonly fresh: string | null
  readonly label: string
  readonly webgl: boolean
  readonly flat: boolean
  readonly onSelect: (id: string) => void
  readonly onOpen: () => void
}

const STEP: Record<string, (columns: number) => number> = {
  ArrowRight: () => 1,
  ArrowLeft: () => -1,
  ArrowDown: (columns) => columns,
  ArrowUp: (columns) => -columns,
}

function columnsOf(node: HTMLElement | null): number {
  if (node === null) return 1
  const tracks = getComputedStyle(node).gridTemplateColumns.split(" ").filter(Boolean)
  return Math.max(1, tracks.length)
}

export function ToolGrid({
  tools,
  families,
  selected,
  fresh,
  label,
  webgl,
  flat,
  onSelect,
  onOpen,
}: ToolGridProps) {
  const grid = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = STEP[event.key]
    if (step === undefined || tools.length === 0) return
    event.preventDefault()
    const index = tools.findIndex((tool) => tool.resource_id === selected)
    const target = Math.min(tools.length - 1, Math.max(0, index + step(columnsOf(grid.current))))
    const next = tools[target]
    if (next === undefined) return
    onSelect(next.resource_id)
    document.getElementById(`tool-${next.resource_id}`)?.focus()
  }
  return (
    <div
      ref={grid}
      role="listbox"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
    >
      {tools.map((tool, index) => {
        const id = tool.resource_id
        const active = id === selected
        const shape = shapeOf(tool, families.get(id) ?? "cutting")
        return (
          <div
            key={id}
            id={`tool-${id}`}
            role="option"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => {
              onSelect(id)
              onOpen()
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return
              event.preventDefault()
              onSelect(id)
              onOpen()
            }}
            onPointerEnter={() => setHovered(id)}
            onPointerLeave={() => setHovered(null)}
            className={cn(
              "group relative flex cursor-pointer flex-col overflow-hidden rounded-lg panel outline-none transition-[border-color,box-shadow] duration-(--duration-fast) hover:border-signal/45 focus-visible:ring-2 focus-visible:ring-ring",
              active && "border-signal ring-2 ring-signal/30",
              fresh === id && "ring-2 ring-signal/40",
            )}
          >
            <div className="relative aspect-square bg-[radial-gradient(ellipse_at_50%_60%,var(--color-muted),transparent_68%)]">
              {webgl ? (
                <ToolTile
                  shape={shape}
                  diameter={tool.diameter_mm}
                  length={tool.work_length_mm}
                  hot={hovered === id}
                  dim={false}
                  phase={index}
                />
              ) : (
                flat && <ModelImage name={`tool-${shape}`} className="p-5" />
              )}
            </div>
            <div className="grid gap-0.5 px-3 pt-1 pb-2.5">
              <span className={cn("font-medium", active && "text-signal-ink")}>{id}</span>
              <span className="truncate text-sm text-muted-foreground">{tool.description}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
