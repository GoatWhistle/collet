"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import { flowMaterial } from "@/components/three/materials/flow"
import type { Track } from "./track"

export interface ConveyorProps {
  readonly track: Track
  readonly routed: number
  readonly focus: number | null
}

export function Conveyor({ track, routed, focus }: ConveyorProps) {
  const open = Math.max(routed, 0)
  const blockedFrom =
    open < track.stationAlong.length
      ? (track.stationAlong[open] ?? track.length) - 1.2
      : track.length + 10
  const material = useMemo(() => flowMaterial(track.length, blockedFrom), [track, blockedFrom])
  useEffect(() => () => material.dispose(), [material])
  useFrame((_, delta) => {
    const uniforms = material.uniforms
    const step = 1 - Math.exp(-6 * Math.min(delta, 0.05))
    if (uniforms.uFocusOn !== undefined)
      uniforms.uFocusOn.value += ((focus === null ? 0 : 1) - uniforms.uFocusOn.value) * step
    if (focus !== null && uniforms.uFocus !== undefined) {
      const goal = track.stationAlong[focus] ?? -100
      uniforms.uFocus.value += (goal - uniforms.uFocus.value) * step
    }
  })
  return <mesh geometry={track.geometry} material={material} renderOrder={2} />
}
