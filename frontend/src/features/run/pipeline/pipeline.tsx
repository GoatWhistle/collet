"use client"

import { AnimatePresence } from "motion/react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { NoWebgl } from "@/components/states/no-webgl"
import { SceneCanvas } from "@/components/three"
import { useChanges } from "@/features/run/changes"
import { RiskScene, routeMachines } from "@/features/run/risks"
import { type RunReport, useCatalog, useRunGeometry } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { EvolutionScene } from "./evolution-scene"
import { MachineAside } from "./machine-aside"
import { RouteList } from "./route-list"
import { buildStages, layoutOf } from "./stages"
import { StepPanel } from "./step-panel"
import { useStageSolids } from "./use-stage-solids"
import { PANEL_INSET, useWide } from "./use-wide"

export interface PipelineProps {
  readonly report: RunReport
  readonly initialStep?: number | null
  readonly initialMachine?: string | null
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

export function Pipeline({ report, initialStep = null, initialMachine = null }: PipelineProps) {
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
  const [machine, setMachine] = useState<string | null>(initialMachine)
  const [hovered, setHovered] = useState<number | null>(null)
  const setFocus = useCallback((value: number | null) => {
    setFocusState(value)
    if (value !== null) setMachine(null)
  }, [])
  const toggle = useCallback((index: number) => {
    setMachine(null)
    setFocusState((current) => (current === index ? null : index))
  }, [])
  const chooseMachine = useCallback((id: string) => {
    setFocusState(null)
    setMachine((current) => (current === id ? null : id))
  }, [])
  useArrowKeys(stages.length, focus, setFocus)
  const stage = focus === null ? undefined : stages[focus]
  const risks = useMemo(
    () => new Map(report.forecast.risks.map((risk) => [risk.machine_id, risk])),
    [report],
  )
  const changes = useChanges(report)
  const wide = useWide()
  const inline = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!wide && (focus !== null || machine !== null))
      inline.current?.scrollIntoView({ block: "start", behavior: "smooth" })
  }, [wide, focus, machine])
  const riskMachines = useMemo(
    () => routeMachines(report, catalog.data?.machines),
    [report, catalog.data],
  )
  const chosen = riskMachines.find((item) => item.id === machine)
  const aside =
    chosen !== undefined ? (
      <MachineAside
        key={`machine-${chosen.id}`}
        report={report}
        machine={chosen}
        onClose={() => setMachine(null)}
      />
    ) : stage !== undefined ? (
      <StepPanel
        key="panel"
        report={report}
        stage={stage}
        total={stages.length}
        machines={machines}
        onStep={setFocus}
        onClose={() => setFocus(null)}
      />
    ) : null

  return (
    <div className="@container relative flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col @3xl:flex-row">
        <div className="relative order-1 h-[46svh] min-h-72 @3xl:order-2 @3xl:h-auto @3xl:min-w-0 @3xl:flex-1">
          {chosen !== undefined ? (
            <RiskScene
              machines={riskMachines}
              focus={chosen.id}
              onSelect={chooseMachine}
              inset={wide ? PANEL_INSET : 0}
            />
          ) : (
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
          )}
          {wide && (
            <div className="pointer-events-none absolute top-4 right-4 bottom-24 flex w-[28rem]">
              <AnimatePresence mode="popLayout" initial={false}>
                {aside}
              </AnimatePresence>
            </div>
          )}
        </div>
        <div
          data-route-scroll
          className="order-2 border-line @3xl:order-1 @3xl:w-80 @3xl:shrink-0 @3xl:overflow-y-auto @3xl:border-r"
        >
          {!wide && aside !== null && (
            <div ref={inline} className="scroll-mt-16 px-4 pt-3">
              {aside}
            </div>
          )}
          <RouteList
            stages={stages}
            risks={risks}
            changes={changes}
            focus={focus}
            machine={chosen?.id ?? null}
            hovered={hovered}
            onSelect={toggle}
            onMachine={chooseMachine}
            onHover={setHovered}
          />
        </div>
      </div>
    </div>
  )
}
