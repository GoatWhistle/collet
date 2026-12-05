"use client"

import { ArrowLeftIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { NoWebgl } from "@/components/states/no-webgl"
import { SceneCanvas } from "@/components/three"
import { Button } from "@/components/ui/button"
import { type RunReport, useCatalog, useRunGeometry } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { EvolutionScene } from "./evolution-scene"
import { buildStages, layoutOf } from "./stages"
import { StepList } from "./step-list"
import { StepPanel } from "./step-panel"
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

function Overview({ onOverview }: { readonly onOverview: () => void }) {
  const { t } = useT()
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      className="absolute top-4 left-4"
    >
      <Button variant="secondary" className="h-10 rounded-xl" onClick={onOverview}>
        <ArrowLeftIcon />
        {t("run.pipeline.overview")}
      </Button>
    </motion.div>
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
  const risks = useMemo(
    () => Object.fromEntries(report.forecast.risks.map((risk) => [risk.machine_id, risk.level])),
    [report],
  )

  return (
    <div className="@container relative flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col @3xl:flex-row">
        <div className="relative order-1 h-[46svh] min-h-72 @3xl:order-2 @3xl:h-auto @3xl:min-w-0 @3xl:flex-1">
          <SceneCanvas
            camera={{ position: [0, 9, 16], fov: 30 }}
            post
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
          <AnimatePresence initial={false}>
            {focus !== null && <Overview key="overview" onOverview={() => setFocus(null)} />}
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-y-4 right-4 hidden w-[26rem] @3xl:flex">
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
        <div className="order-2 border-line @3xl:order-1 @3xl:w-80 @3xl:shrink-0 @3xl:overflow-y-auto @3xl:border-r">
          {stage !== undefined && (
            <div className="px-4 pt-3 @3xl:hidden">
              <StepPanel
                report={report}
                stage={stage}
                total={stages.length}
                changed={solids?.states[stage.shape]?.changed ?? true}
                machines={machines}
                onStep={setFocus}
                onClose={() => setFocus(null)}
              />
            </div>
          )}
          <StepList
            stages={stages}
            risks={risks}
            focus={focus}
            hovered={hovered}
            onSelect={toggle}
            onHover={setHovered}
          />
        </div>
      </div>
    </div>
  )
}
