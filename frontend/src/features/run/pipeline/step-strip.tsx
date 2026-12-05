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
        {stages.map((stage, index) => {
          const blocked = stage.kind === "blocked"
          const active = focus === stage.index
          return (
            <motion.li
              key={stage.key}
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
                onClick={() => onSelect(stage.index)}
                onPointerEnter={() => onHover(stage.index)}
                onPointerLeave={() => onHover(null)}
                onFocus={() => onHover(stage.index)}
                onBlur={() => onHover(null)}
                className={cn(
                  "panel-glass grid min-h-14 w-40 gap-0.5 rounded-xl px-3 py-2 text-left transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]",
                  "hover:border-signal/50",
                  hovered === stage.index && "border-signal/50",
                  active && "selected-signal",
                  blocked && "border-warning/40",
                )}
              >
                <span className="eyebrow flex items-center gap-1.5">
                  {blocked ? (
                    <>
                      <TriangleAlertIcon className="size-3.5 text-warning" aria-hidden="true" />
                      {t("run.pipeline.blocked")}
                    </>
                  ) : (
                    <>
                      {stage.kind === "blank" ? t("run.pipeline.start") : stage.number}
                      <span className="ml-auto">{stage.machineId}</span>
                    </>
                  )}
                </span>
                <span className="truncate text-sm">
                  {stage.kind === "blank" ? t("run.pipeline.blank") : stage.name}
                </span>
              </button>
            </motion.li>
          )
        })}
      </ol>
    </nav>
  )
}
