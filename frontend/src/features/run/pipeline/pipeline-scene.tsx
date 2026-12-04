"use client"

import { useEffect, useMemo } from "react"
import { Floor, type PartGeometry } from "@/components/three"
import { Conveyor } from "./conveyor"
import { Director } from "./director"
import { Station } from "./station"
import { routeSpan, type StationData } from "./stations"
import { buildTrack } from "./track"
import { Traveler } from "./traveler"

export interface PipelineSceneProps {
  readonly stations: readonly StationData[]
  readonly routed: number
  readonly geometry: PartGeometry | null
  readonly focus: number | null
  readonly hovered: number | null
  readonly onSelect: (index: number) => void
  readonly onHover: (index: number | null) => void
}

export function PipelineScene({
  stations,
  routed,
  geometry,
  focus,
  hovered,
  onSelect,
  onHover,
}: PipelineSceneProps) {
  const track = useMemo(() => buildTrack(stations), [stations])
  const span = useMemo(() => routeSpan(stations), [stations])
  useEffect(() => () => track.geometry.dispose(), [track])
  useEffect(() => {
    document.body.style.cursor = hovered === null ? "" : "pointer"
    return () => {
      document.body.style.cursor = ""
    }
  }, [hovered])
  return (
    <>
      {stations.map((station) => (
        <Station
          key={station.key}
          station={station}
          geometry={geometry}
          state={focus === null ? "idle" : focus === station.index ? "focus" : "dim"}
          hovered={hovered === station.index}
          onSelect={onSelect}
          onHover={onHover}
        />
      ))}
      <Conveyor track={track} routed={routed} focus={focus} />
      {geometry !== null && (
        <Traveler track={track} geometry={geometry} routed={routed} focus={focus} />
      )}
      <Floor size={Math.max(60, span * 2)} cell={0.5} pulse={0.4} />
      <Director stations={stations} span={span} focus={focus} />
    </>
  )
}
