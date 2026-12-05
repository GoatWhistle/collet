"use client"

import { useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import { Floor } from "@/components/three"
import { shadowMaterial } from "@/components/three/part"
import { Conveyor } from "./conveyor"
import { Director } from "./director"
import { StageItem } from "./stage-item"
import { gridOf, type StageData, type StageLayout } from "./stages"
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
  const width = useThree((state) => state.size.width)
  const grid = useMemo(() => gridOf(stages.length, layout, width), [stages, layout, width])
  const tracks = useMemo(
    () =>
      grid.rows.map((row) => ({
        first: row[0] ?? 0,
        track: buildTrack(row.map((index) => grid.places[index] ?? [0, 0, 0])),
      })),
    [grid],
  )
  const shadow = useMemo(() => shadowMaterial(0.2, 0.12, 0.7), [])
  useEffect(
    () => () => {
      for (const item of tracks) item.track.geometry.dispose()
    },
    [tracks],
  )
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
          place={grid.places[stage.index] ?? [0, 0, 0]}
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
      {tracks.map((item) => (
        <Conveyor
          key={item.first}
          track={item.track}
          routed={routed + 1 - item.first}
          focus={focus === null ? null : -1}
        />
      ))}
      <Floor size={Math.max(60, grid.width * 2)} cell={0.5} pulse={0.3} />
      <Director grid={grid} focus={focus} />
    </>
  )
}
