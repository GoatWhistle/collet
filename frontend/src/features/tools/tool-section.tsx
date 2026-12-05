"use client"

import { AnimatePresence, motion } from "motion/react"
import type { CatalogResource } from "@/lib/api"
import { formatNumber, useT } from "@/lib/i18n"
import { ToolCard } from "./tool-card"
import type { Family } from "./tool-family"

const EASE = [0.22, 1, 0.36, 1] as const

export interface ToolSectionProps {
  readonly family: Family
  readonly tools: readonly CatalogResource[]
  readonly webgl: boolean
  readonly flat: boolean
  readonly hovered: string | null
  readonly fresh: string | null
  readonly delay: (id: string, index: number) => number
  readonly onHover: (id: string | null) => void
  readonly onDelete: (id: string) => void
}

export function ToolSection({
  family,
  tools,
  webgl,
  flat,
  hovered,
  fresh,
  delay,
  onHover,
  onDelete,
}: ToolSectionProps) {
  const { t, locale } = useT()
  if (tools.length === 0) return null
  return (
    <section className="grid gap-5" aria-labelledby={`family-${family}`}>
      <h2 id={`family-${family}`} className="text-title flex items-baseline gap-3">
        {t(`tools.family.${family}`)}
        <span className="text-sm text-muted-foreground">{formatNumber(locale, tools.length)}</span>
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        <AnimatePresence mode="popLayout">
          {tools.map((tool, index) => (
            <motion.li
              key={tool.resource_id}
              id={`tool-${tool.resource_id}`}
              layout
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
              transition={{
                duration: 0.28,
                ease: EASE,
                delay: delay(tool.resource_id, index),
                layout: { duration: 0.28, ease: EASE },
              }}
            >
              <ToolCard
                tool={tool}
                family={family}
                index={index}
                webgl={webgl}
                flat={flat}
                hot={hovered === tool.resource_id}
                dim={hovered !== null && hovered !== tool.resource_id}
                fresh={fresh === tool.resource_id}
                onHover={onHover}
                onDelete={() => onDelete(tool.resource_id)}
              />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}
