"use client"

import type { KeyboardEvent } from "react"
import type { CatalogResource } from "@/lib/api"
import { formatNumber, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface ToolListProps {
  readonly tools: readonly CatalogResource[]
  readonly selected: string | null
  readonly fresh: string | null
  readonly label: string
  readonly onSelect: (id: string) => void
}

const STEP: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 }

export function ToolList({ tools, selected, fresh, label, onSelect }: ToolListProps) {
  const { t, locale } = useT()
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = STEP[event.key]
    if (step === undefined || tools.length === 0) return
    event.preventDefault()
    const index = tools.findIndex((tool) => tool.resource_id === selected)
    const next = tools[Math.min(tools.length - 1, Math.max(0, index + step))]
    if (next === undefined) return
    onSelect(next.resource_id)
    document.getElementById(`tool-${next.resource_id}`)?.focus()
  }
  return (
    <div
      role="listbox"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="panel grid divide-y divide-line overflow-hidden rounded-xl"
    >
      {tools.map((tool) => {
        const active = tool.resource_id === selected
        return (
          <button
            key={tool.resource_id}
            id={`tool-${tool.resource_id}`}
            type="button"
            role="option"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(tool.resource_id)}
            className={cn(
              "relative grid min-h-12 grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-4 px-4 py-2.5 text-left transition-colors duration-(--duration-fast) outline-none hover:bg-surface-2 focus-visible:bg-surface-2 md:grid-cols-[5rem_minmax(0,1fr)_6rem_6rem]",
              active && "selected-signal",
              fresh === tool.resource_id && "ring-2 ring-signal/40 ring-inset",
            )}
          >
            {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-signal" />}
            <span className="font-medium tabular-nums">{tool.resource_id}</span>
            <span className="truncate text-muted-foreground">{tool.description}</span>
            <span className="text-sm text-muted-foreground tabular-nums">
              {tool.diameter_mm !== null &&
                t("tools.diameterShort", { diameter: formatNumber(locale, tool.diameter_mm, 2) })}
            </span>
            <span className="hidden text-sm text-muted-foreground tabular-nums md:block">
              {tool.work_length_mm !== null &&
                t("tools.length", { length: formatNumber(locale, tool.work_length_mm, 1) })}
            </span>
          </button>
        )
      })}
    </div>
  )
}
