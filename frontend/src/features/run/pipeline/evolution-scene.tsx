"use client"

import { useEffect, useMemo } from "react"
import { Floor } from "@/components/three"
import { shadowMaterial } from "@/components/three/part"
import { Conveyor } from "./conveyor"
import { Director } from "./director"
import { StageItem } from "./stage-item"
import { type StageData, type StageLayout, stageSpan } from "./stages"
import { buildTrack } from "./track"
import type { StageSolids } from "./use-stage-solids"

export interface EvolutionSceneProps {
  readonly stages: readonly StageData[]
  readonly layout: StageLayout
  readonly solids: StageSolids | null
  readonly routed: number
  readonly focus: number | null
  readonly hovered: number | null
  readonly onSelect: (index: number) => void
  readonly onHover: (index: number | null) => void
}

export function EvolutionScene(props: EvolutionSceneProps) {
  const { stages, layout, solids, routed, focus, hovered, onSelect, onHover } = props
  const track = useMemo(() => buildTrack(stages), [stages])
  const span = useMemo(() => stageSpan(stages, layout), [stages, layout])
  const shadow = useMemo(() => shadowMaterial(0.2, 0.12, 0.7), [])
  useEffect(() => () => track.geometry.dispose(), [track])
  useEffect(() => () => shadow.dispose(), [shadow])
  useEffect(() => {
    document.body.style.cursor = hovered === null ? "" : "pointer"
    return () => {
      document.body.style.cursor = ""
    }
  }, [hovered])
  return (
    <>
      {stages.map((stage) => (
        <StageItem
          key={stage.key}
          stage={stage}
          layout={layout}
          profile={solids?.profile ?? null}
          mesh={solids?.meshes[stage.shape]}
          changed={solids?.states[stage.shape]?.changed ?? false}
          mode={focus === null ? "idle" : focus === stage.index ? "focus" : "dim"}
          hovered={hovered === stage.index}
          shadow={shadow}
          onSelect={onSelect}
          onHover={onHover}
        />
      ))}
      <Conveyor track={track} routed={routed + 1} focus={focus} />
      <Floor size={Math.max(60, span * 2)} cell={0.5} pulse={0.3} />
      <Director stages={stages} span={span} focus={focus} />
    </>
  )
}
