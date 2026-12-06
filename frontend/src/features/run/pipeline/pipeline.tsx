"use client"

import { AnimatePresence } from "motion/react"
import { useMemo } from "react"
import { useChanges } from "@/features/run/changes"
import { type RiskMachine, routeMachines } from "@/features/run/risks"
import { type CatalogMachine, type RunReport, useCatalog, useRunGeometry } from "@/lib/api"
import { useSceneMode } from "@/lib/scene-mode"
import { MachineAside } from "./machine-aside"
import { RouteList } from "./route-list"
import { RunScene } from "./run-scene"
import { buildStages, layoutOf, type StageData } from "./stages"
import { StepPanel } from "./step-panel"
import { useSelection } from "./use-selection"
import { useStageSolids } from "./use-stage-solids"
import { PANEL_INSET, useWide } from "./use-wide"

export interface PipelineProps {
  readonly report: RunReport
  readonly initialStep?: number | null
  readonly initialMachine?: string | null
  readonly onCard: (number: string) => void
}

interface SideProps {
  readonly report: RunReport
  readonly chosen: RiskMachine | undefined
  readonly stage: StageData | undefined
  readonly total: number
  readonly machines: readonly CatalogMachine[]
  readonly onMachineClose: () => void
  readonly onStep: (index: number | null) => void
  readonly onCard: (number: string) => void
}

function sideOf(props: SideProps) {
  const { report, chosen, stage, total, machines, onMachineClose, onStep, onCard } = props
  if (chosen !== undefined)
    return (
      <MachineAside
        key={`machine-${chosen.id}`}
        report={report}
        machine={chosen}
        onClose={onMachineClose}
      />
    )
  if (stage === undefined) return null
  return (
    <StepPanel
      key="panel"
      report={report}
      stage={stage}
      total={total}
      machines={machines}
      onStep={onStep}
      onClose={() => onStep(null)}
      onCard={onCard}
    />
  )
}

export function Pipeline({
  report,
  initialStep = null,
  initialMachine = null,
  onCard,
}: PipelineProps) {
  const catalog = useCatalog()
  const geometry = useRunGeometry(report.run_id)
  const machines = catalog.data?.machines ?? []
  const stages = useMemo(() => buildStages(report), [report])
  const layout = useMemo(() => layoutOf(report), [report])
  const { flat } = useSceneMode()
  const solids = useStageSolids(geometry.data ?? null, report, flat === false)
  const { focus, machine, setFocus, setMachine, toggle, chooseMachine } = useSelection(
    stages.length,
    initialStep === null ? null : Math.min(initialStep + 1, stages.length - 1),
    initialMachine,
  )
  const stage = focus === null ? undefined : stages[focus]
  const risks = useMemo(
    () => new Map(report.forecast.risks.map((risk) => [risk.machine_id, risk])),
    [report],
  )
  const changes = useChanges(report)
  const wide = useWide()
  const riskMachines = useMemo(
    () => routeMachines(report, catalog.data?.machines),
    [report, catalog.data],
  )
  const chosen = riskMachines.find((item) => item.id === machine)
  const aside = sideOf({
    report,
    chosen,
    stage,
    total: stages.length,
    machines,
    onMachineClose: () => setMachine(null),
    onStep: setFocus,
    onCard,
  })

  return (
    <div className="@container relative flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col @3xl:flex-row">
        <div className="relative order-1 min-h-24 basis-[36svh] @3xl:order-2 @3xl:h-auto @3xl:min-h-56 @3xl:min-w-0 @3xl:flex-1">
          <RunScene
            report={report}
            machines={riskMachines}
            chosen={chosen}
            onMachine={chooseMachine}
            stage={stage}
            finished={stages[report.steps.length]}
            layout={layout}
            solids={solids}
            inset={wide && aside !== null ? PANEL_INSET : 0}
          />
          {wide && (
            <div className="pointer-events-none absolute top-4 right-4 bottom-24 flex w-[28rem] items-start [@media(max-height:34rem)]:top-2 [@media(max-height:34rem)]:bottom-2">
              <AnimatePresence mode="popLayout" initial={false}>
                {aside}
              </AnimatePresence>
            </div>
          )}
        </div>
        <div className="relative order-2 flex min-h-40 flex-1 flex-col border-line @3xl:order-1 @3xl:min-h-0 @3xl:w-80 @3xl:flex-none @3xl:border-r">
          <div data-route-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <RouteList
              stages={stages}
              risks={risks}
              changes={changes}
              rerun={report.parent_run_id != null}
              focus={focus}
              machine={chosen?.id ?? null}
              onSelect={toggle}
              onMachine={chooseMachine}
            />
          </div>
          {!wide && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[max(100%,16rem)] items-end p-2">
              <AnimatePresence mode="popLayout" initial={false}>
                {aside}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
