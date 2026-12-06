"use client"

import { TriangleAlertIcon, TruckIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { type GraphNode, NODE_H, NODE_W } from "./layout"

export interface GraphNodeButtonProps {
  readonly node: GraphNode
  readonly selected: boolean
  readonly related: boolean
  readonly dim: boolean
  readonly onSelect: () => void
}

export function GraphNodeButton({ node, selected, related, dim, onSelect }: GraphNodeButtonProps) {
  const name = node.step?.name ?? node.blocked?.name ?? node.id
  const blocked = node.blocked !== undefined
  const transport = node.step?.kind === "transport"
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      title={name}
      style={{ left: node.x, top: node.y, width: NODE_W, height: NODE_H }}
      className={cn(
        "absolute z-10 grid content-start gap-0.5 rounded-lg border bg-surface-1 px-2.5 py-2 text-left outline-none inset-shadow-bevel transition-[opacity,border-color,background-color,box-shadow] duration-150 hover:border-line-loud focus-visible:ring-3 focus-visible:ring-ring/50",
        blocked ? "border-dashed border-warning" : "border-line-strong",
        related && !selected && "border-signal/60",
        selected && "selected-signal ring-1 ring-signal/50",
        dim && "opacity-45",
      )}
    >
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
        {node.step !== undefined && <span>{node.step.number}</span>}
        <span className="font-medium text-foreground">{node.id}</span>
        <span className="ml-auto inline-flex items-center gap-1">
          {transport && <TruckIcon className="size-3" aria-hidden="true" />}
          {blocked ? (
            <TriangleAlertIcon className="size-3.5 text-warning" aria-hidden="true" />
          ) : (
            node.step?.machine_id
          )}
        </span>
      </span>
      <span lang="ru" className="line-clamp-2 text-sm leading-snug text-pretty">
        {name}
      </span>
    </button>
  )
}
