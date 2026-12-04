"use client"

import { ArrowLeftIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { NoWebgl } from "@/components/states/no-webgl"
import { SceneCanvas } from "@/components/three"
import { Button } from "@/components/ui/button"
import { type RunReport, useCatalog, useRunGeometry } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { PipelineScene } from "./pipeline-scene"
import { buildStations } from "./stations"
import { StepDetail } from "./step-detail"
import { StepStrip } from "./step-strip"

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

function OverviewButton({ onClick }: { readonly onClick: () => void }) {
  const { t } = useT()
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      className="absolute top-4 left-4 md:left-6"
    >
      <Button
        variant="secondary"
        size="lg"
        className="h-11 rounded-xl backdrop-blur-md"
        onClick={onClick}
      >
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
  const stations = useMemo(
    () => buildStations(report, catalog.data?.machines ?? []),
    [report, catalog.data],
  )
  const [focus, setFocusState] = useState<number | null>(initialStep)
  const [hovered, setHovered] = useState<number | null>(null)
  const setFocus = useCallback((value: number | null) => setFocusState(value), [])
  const toggle = useCallback(
    (index: number) => setFocusState((current) => (current === index ? null : index)),
    [],
  )
  useArrowKeys(stations.length, focus, setFocus)

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="relative h-[46svh] min-h-72 md:h-auto md:flex-1">
        {catalog.data !== undefined && (
          <SceneCanvas
            camera={{ position: [0, 9, 22], fov: 32 }}
            fallback={<NoWebgl />}
            label={t("run.sceneLabel")}
            onMissed={() => setFocus(null)}
          >
            <PipelineScene
              stations={stations}
              routed={report.steps.length}
              geometry={geometry.data ?? null}
              focus={focus}
              hovered={hovered}
              onSelect={toggle}
              onHover={setHovered}
            />
          </SceneCanvas>
        )}
        <AnimatePresence>
          {focus !== null && <OverviewButton onClick={() => setFocus(null)} />}
        </AnimatePresence>
      </div>
      <div className="pointer-events-none z-10 flex flex-col items-center gap-3 pt-3 pb-20 md:absolute md:inset-x-0 md:bottom-0 md:pb-6">
        <div className="w-full px-4 md:flex md:justify-center md:px-6">
          <AnimatePresence mode="wait">
            {focus !== null && (
              <StepDetail
                key={focus}
                report={report}
                index={focus}
                machines={machines}
                onStep={setFocus}
              />
            )}
          </AnimatePresence>
        </div>
        <StepStrip
          stations={stations}
          focus={focus}
          hovered={hovered}
          onSelect={toggle}
          onHover={setHovered}
        />
      </div>
    </div>
  )
}
