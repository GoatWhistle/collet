"use client"

import { TriangleAlertIcon } from "lucide-react"
import { useEffect, useRef } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { ChangesSummary, type RunChanges } from "@/features/run/changes"
import type { RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { nextStation, routeGroups } from "./route-groups"
import { BlankRow, MoveRow, OperationRow, type RowProps } from "./route-rows"
import type { StageData } from "./stages"
import { StationHeader } from "./station-header"

type Risk = RunReport["forecast"]["risks"][number]

export interface RouteListProps {
  readonly stages: readonly StageData[]
  readonly risks: ReadonlyMap<string, Risk>
  readonly changes: RunChanges | null
  readonly rerun: boolean
  readonly focus: number | null
  readonly machine: string | null
  readonly onSelect: (index: number) => void
  readonly onMachine: (machine: string) => void
}

export function RouteList(props: RouteListProps) {
  const { stages, risks, changes, rerun, focus, machine, onSelect, onMachine } = props
  const { t } = useT()
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focus === null) return
    const row = list.current?.querySelector<HTMLElement>(`[data-stage="${focus}"]`)
    const box = list.current?.closest<HTMLElement>("[data-route-scroll]")
    if (row == null || box == null || box.scrollHeight <= box.clientHeight) return
    const outer = box.getBoundingClientRect()
    const inner = row.getBoundingClientRect()
    if (inner.top >= outer.top && inner.bottom <= outer.bottom) return
    box.scrollBy({
      top: inner.top - outer.top - outer.height / 2 + inner.height / 2,
      behavior: "smooth",
    })
  }, [focus])
  const groups = routeGroups(stages)
  const row = (stage: StageData): RowProps => ({
    stage,
    active: focus === stage.index,
    before: changes?.before.get(stage.operationId),
    onSelect,
  })
  return (
    <nav aria-label={t("run.pipeline.steps")} className="min-h-0">
      <h2 className="px-4 pt-4 font-medium">{t("run.pipeline.title")}</h2>
      {changes !== null ? (
        <ChangesSummary changes={changes} />
      ) : (
        rerun && <Skeleton className="mx-2 mt-2 h-10 rounded-lg" />
      )}
      <div ref={list} className="grid p-2 pb-24">
        {groups.map((group, order) => {
          if (group.kind === "blank") return <BlankRow key="blank" {...row(group.stage)} />
          if (group.kind === "move")
            return (
              <MoveRow
                key={group.stage.key}
                {...row(group.stage)}
                to={nextStation(groups, order)}
              />
            )
          if (group.kind === "blocked")
            return (
              <section key="blocked" className="grid gap-0.5">
                <p className="flex items-center gap-2 px-2.5 pt-4 pb-1 font-medium text-warning">
                  <TriangleAlertIcon className="size-4" aria-hidden="true" />
                  {t("run.pipeline.blocked")}
                </p>
                {group.stages.map((stage) => (
                  <OperationRow key={stage.key} {...row(stage)} />
                ))}
              </section>
            )
          return (
            <section key={group.stages[0]?.key} className="grid gap-0.5">
              <StationHeader
                machine={group.machine}
                risk={risks.get(group.machine)}
                active={machine === group.machine}
                onSelect={onMachine}
              />
              {group.stages.map((stage) => (
                <OperationRow key={stage.key} {...row(stage)} />
              ))}
            </section>
          )
        })}
      </div>
    </nav>
  )
}
