"use client"

import { TriangleAlertIcon } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useRef } from "react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { StageData } from "./stages"

export interface StepStripProps {
  readonly stages: readonly StageData[]
  readonly focus: number | null
  readonly hovered: number | null
  readonly onSelect: (index: number) => void
  readonly onHover: (index: number | null) => void
}

export function StepStrip({ stages, focus, hovered, onSelect, onHover }: StepStripProps) {
  const { t } = useT()
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (focus === null) return
    list.current?.children
      .item(focus)
      ?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" })
  }, [focus])
  return (
    <nav aria-label={t("run.pipeline.steps")} className="pointer-events-auto w-full">
      <ol
        ref={list}
        className="flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:px-6"
      >
        {stages.map((station, index) => {
          const blocked = station.kind === "blocked"
          const active = focus === station.index
          return (
            <motion.li
              key={station.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.22,
                delay: Math.min(index, 16) * 0.025,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="shrink-0"
            >
              <button
                type="button"
                aria-current={active ? "step" : undefined}
                onClick={() => onSelect(station.index)}
                onPointerEnter={() => onHover(station.index)}
                onPointerLeave={() => onHover(null)}
                onFocus={() => onHover(station.index)}
                onBlur={() => onHover(null)}
                className={cn(
                  "grid min-h-14 w-40 gap-0.5 rounded-xl border bg-card/70 px-3 py-2 text-left backdrop-blur-md transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]",
                  "hover:border-signal/50 hover:bg-card",
                  hovered === station.index && "border-signal/50 bg-card",
                  active && "border-signal bg-signal/10",
                  blocked && "border-warning/40",
                )}
              >
                <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                  {blocked ? (
                    <>
                      <TriangleAlertIcon className="size-3.5 text-warning" aria-hidden="true" />
                      {t("run.pipeline.blocked")}
                    </>
                  ) : (
                    <>
                      {station.kind === "blank" ? t("run.pipeline.start") : station.number}
                      <span className="ml-auto">{station.machineId}</span>
                    </>
                  )}
                </span>
                <span className="truncate text-sm">
                  {station.kind === "blank" ? t("run.pipeline.blank") : station.name}
                </span>
              </button>
            </motion.li>
          )
        })}
      </ol>
    </nav>
  )
}
