"use client"

import { useMemo } from "react"
import { cn } from "@/lib/utils"
import { type RuleChip, ruleChips } from "./chips"
import { GraphNodeButton } from "./graph-node"
import { type GraphLayout, type Link, linkKey } from "./layout"
import type { Selection } from "./selection"
import { useRuleLabel } from "./use-rule-label"

export interface GraphCanvasProps {
  readonly layout: GraphLayout
  readonly selection: Selection
  readonly onSelect: (selection: Selection) => void
}

function focusOf(layout: GraphLayout, selection: Selection) {
  if (selection === null) return null
  if (selection.kind === "links") {
    const keys = new Set(selection.links.map(linkKey))
    const nodes = new Set(selection.links.flatMap((link) => [link.before, link.after]))
    return { keys, nodes }
  }
  const touching = layout.edges.filter(
    (edge) =>
      edge.direct && (edge.link.before === selection.id || edge.link.after === selection.id),
  )
  return {
    keys: new Set(touching.map((edge) => edge.key)),
    nodes: new Set([selection.id, ...touching.flatMap((e) => [e.link.before, e.link.after])]),
  }
}

function Chip({
  chip,
  active,
  dim,
  onSelect,
}: {
  readonly chip: RuleChip
  readonly active: boolean
  readonly dim: boolean
  readonly onSelect: (links: readonly Link[]) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(chip.links)}
      style={{ left: chip.x, top: chip.y }}
      className={cn(
        "absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-md border border-line-strong bg-surface-2 px-1.5 py-0.5 text-xs font-medium tabular-nums inset-shadow-bevel outline-none transition-[opacity,background-color,border-color] duration-150 hover:border-signal hover:text-signal-ink focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "selected-signal border-signal text-signal-ink",
        dim && "opacity-35",
      )}
    >
      {chip.label}
    </button>
  )
}

export function GraphCanvas({ layout, selection, onSelect }: GraphCanvasProps) {
  const label = useRuleLabel()
  const byId = useMemo(() => new Map(layout.nodes.map((node) => [node.id, node])), [layout])
  const chips = useMemo(
    () => ruleChips(layout.edges, byId, label.short),
    [layout, byId, label.short],
  )
  const focus = focusOf(layout, selection)
  const visible = layout.edges.filter((edge) => edge.direct || focus?.keys.has(edge.key))
  return (
    <div className="relative mx-auto" style={{ width: layout.width, height: layout.height }}>
      <svg
        aria-hidden="true"
        width={layout.width}
        height={layout.height}
        className="absolute inset-0 overflow-visible"
      >
        <defs>
          {["idle", "active"].map((tone) => (
            <marker
              key={tone}
              id={`graph-arrow-${tone}`}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path
                d="M0 0 L8 4 L0 8 z"
                className={tone === "active" ? "fill-signal" : "fill-line-loud"}
              />
            </marker>
          ))}
        </defs>
        {visible.map((edge) => {
          const active = focus?.keys.has(edge.key) ?? false
          return (
            <path
              key={edge.key}
              d={edge.path}
              fill="none"
              strokeWidth={active ? 2 : 1.5}
              strokeDasharray={edge.link.kind === "order" ? "5 4" : undefined}
              markerEnd={`url(#graph-arrow-${active ? "active" : "idle"})`}
              className={cn(
                "transition-[opacity,stroke] duration-150",
                active ? "stroke-signal" : "stroke-line-loud",
                focus !== null && !active && "opacity-30",
              )}
            />
          )
        })}
      </svg>
      {layout.nodes.map((node) => (
        <GraphNodeButton
          key={node.id}
          node={node}
          selected={selection?.kind === "node" && selection.id === node.id}
          related={focus?.nodes.has(node.id) ?? false}
          dim={focus !== null && !focus.nodes.has(node.id)}
          onSelect={() => onSelect({ kind: "node", id: node.id })}
        />
      ))}
      {chips.map((chip) => {
        const active = chip.links.some((link) => focus?.keys.has(linkKey(link)))
        return (
          <Chip
            key={chip.key}
            chip={chip}
            active={selection?.kind === "links" && active}
            dim={focus !== null && !active}
            onSelect={(links) => onSelect({ kind: "links", links })}
          />
        )
      })}
    </div>
  )
}
