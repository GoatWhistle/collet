"use client"

import { ArrowLeftIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { NoWebgl } from "@/components/states/no-webgl"
import { SceneCanvas } from "@/components/three"
import { Button } from "@/components/ui/button"
import { type RunReport, useCatalog, useRunGeometry } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { EvolutionScene } from "./evolution-scene"
import { buildStages, layoutOf } from "./stages"
import { StepPanel } from "./step-panel"
import { StepStrip } from "./step-strip"
import { useStageSolids } from "./use-stage-solids"

export interface PipelineProps {
  readonly report: RunReport
  readonly initialStep?: number | null
}

function nextFocus(key: string, focus: number | null, total: number): number | null | undefined {
  if (key === "Escape") return null
  if (key === "ArrowRight") return focus === null ? 0 : Math.min(focus + 1, total - 1)
  if (key === "ArrowLeft" && focus !== null) return Math.max(focus - 1, 0)
  return undefined
}

function useArrowKeys(
  total: number,
  focus: number | null,
  setFocus: (value: number | null) => void,
) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, [role=dialog]")
      )
        return
      const next = nextFocus(event.key, focus, total)
      if (next !== undefined) setFocus(next)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [total, focus, setFocus])
}

function Legend({
  focused,
  onOverview,
}: {
  readonly focused: boolean
  readonly onOverview: () => void
}) {
  const { t } = useT()
  return (
    <div className="pointer-events-none absolute top-4 left-4 flex flex-wrap items-center gap-2 @3xl:left-6">
      <AnimatePresence initial={false}>
        {focused && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            className="pointer-events-auto"
          >
            <Button
              variant="secondary"
              size="lg"
              className="h-10 rounded-xl backdrop-blur-md"
              onClick={onOverview}
            >
              <ArrowLeftIcon />
              {t("run.pipeline.overview")}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
      <span className="inline-flex h-10 items-center gap-2 rounded-xl border bg-card/60 px-3 text-xs text-muted-foreground backdrop-blur-md">
        <span
          className="size-2 rounded-full bg-signal shadow-[0_0_10px_var(--signal)]"
          aria-hidden="true"
        />
        {t("run.pipeline.fresh")}
      </span>
    </div>
  )
}

export function Pipeline({ report, initialStep = null }: PipelineProps) {
  const { t } = useT()
  const catalog = useCatalog()
  const geometry = useRunGeometry(report.run_id)
  const machines = catalog.data?.machines ?? []
  const stages = useMemo(() => buildStages(report), [report])
  const layout = useMemo(() => layoutOf(report), [report])
  const solids = useStageSolids(geometry.data ?? null, report)
  const [focus, setFocusState] = useState<number | null>(
    initialStep === null ? null : Math.min(initialStep + 1, stages.length - 1),
  )
  const [hovered, setHovered] = useState<number | null>(null)
  const setFocus = useCallback((value: number | null) => setFocusState(value), [])
  const toggle = useCallback(
    (index: number) => setFocusState((current) => (current === index ? null : index)),
    [],
  )
  useArrowKeys(stages.length, focus, setFocus)
  const stage = focus === null ? undefined : stages[focus]

  return (
    <div className="@container relative flex min-h-0 flex-1 flex-col">
      <div className="relative h-[46svh] min-h-72 @3xl:h-auto @3xl:flex-1">
        <SceneCanvas
          camera={{ position: [0, 3.2, 16], fov: 30 }}
          fallback={<NoWebgl />}
          label={t("run.sceneLabel")}
          onMissed={() => setFocus(null)}
        >
          <EvolutionScene
            stages={stages}
            layout={layout}
            solids={solids}
            routed={report.steps.length}
            focus={focus}
            hovered={hovered}
            onSelect={toggle}
            onHover={setHovered}
          />
        </SceneCanvas>
        <Legend focused={focus !== null} onOverview={() => setFocus(null)} />
      </div>
      <div
        className={cn(
          "pointer-events-none z-10 pt-3 pb-3 transition-[right] duration-300 ease-out @3xl:absolute @3xl:inset-x-0 @3xl:bottom-0 @3xl:pb-5",
          stage !== undefined && "@3xl:right-[27rem]",
        )}
      >
        <StepStrip
          stages={stages}
          focus={focus}
          hovered={hovered}
          onSelect={toggle}
          onHover={setHovered}
        />
      </div>
      <div className="pointer-events-none z-20 px-4 pb-20 @3xl:absolute @3xl:top-4 @3xl:right-4 @3xl:bottom-4 @3xl:flex @3xl:w-[26rem] @3xl:px-0 @3xl:pb-0">
        <AnimatePresence mode="popLayout" initial={false}>
          {stage !== undefined && (
            <StepPanel
              key="panel"
              report={report}
              stage={stage}
              total={stages.length}
              changed={solids?.states[stage.shape]?.changed ?? true}
              machines={machines}
              onStep={setFocus}
              onClose={() => setFocus(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
