"use client"

import { NoWebgl } from "@/components/states/no-webgl"
import { SceneCanvas } from "@/components/three"
import { type RiskMachine, RiskScene } from "@/features/run/risks"
import { useT } from "@/lib/i18n"
import { PartScene } from "./part-scene"
import type { StageData, StageLayout } from "./stages"
import type { StageSolids } from "./use-stage-solids"

export interface RunSceneProps {
  readonly machines: readonly RiskMachine[]
  readonly chosen: RiskMachine | undefined
  readonly onMachine: (id: string) => void
  readonly stage: StageData | undefined
  readonly finished: StageData | undefined
  readonly layout: StageLayout
  readonly solids: StageSolids | null
  readonly inset: number
}

export function RunScene(props: RunSceneProps) {
  const { machines, chosen, onMachine, stage, finished, layout, solids, inset } = props
  const { t } = useT()
  if (chosen !== undefined)
    return <RiskScene machines={machines} focus={chosen.id} onSelect={onMachine} inset={inset} />
  return (
    <SceneCanvas
      camera={{ position: [3.6, 3.4, 5.2], fov: 34 }}
      post
      fallback={<NoWebgl />}
      label={t("run.sceneLabel")}
    >
      <PartScene
        stage={stage ?? finished}
        layout={layout}
        solids={solids}
        focused={stage !== undefined}
        inset={inset}
      />
    </SceneCanvas>
  )
}
