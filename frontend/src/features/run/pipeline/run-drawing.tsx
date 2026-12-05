"use client"

import { useMemo } from "react"
import { PartDrawing } from "@/components/drawing"
import type { RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { type StageData, stageMarks } from "./stages"
import type { StageSolids } from "./use-stage-solids"

export interface RunDrawingProps {
  readonly report: RunReport
  readonly stage: StageData | undefined
  readonly finished: StageData | undefined
  readonly solids: StageSolids | null
  readonly inset: number
}

export function RunDrawing({ report, stage, finished, solids, inset }: RunDrawingProps) {
  const { t } = useT()
  const shown = stage ?? finished
  const marks = useMemo(
    () => (stage === undefined ? null : stageMarks(report, stage)),
    [report, stage],
  )
  const state = shown === undefined ? undefined : solids?.states[shown.shape]
  if (solids === null || state === undefined) return null
  return (
    <div
      className="absolute inset-0 p-6 transition-[padding] duration-(--duration-base) ease-out-quint"
      style={{ paddingRight: inset + 24 }}
    >
      <PartDrawing
        profile={solids.profile}
        state={state}
        marks={marks}
        markKey={stage?.key ?? ""}
        flipped={stage?.flipped === true}
        label={t("run.sceneLabel")}
      />
    </div>
  )
}
