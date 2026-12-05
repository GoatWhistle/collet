"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import { type PartGeometry, PartModel, useKit } from "@/components/three"
import type { Track } from "./track"

const DWELL = 1.1
const MOVE = 0.9

function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

export interface TravelerProps {
  readonly track: Track
  readonly geometry: PartGeometry
  readonly routed: number
  readonly focus: number | null
}

export function Traveler({ track, geometry, routed, focus }: TravelerProps) {
  const kit = useKit(0, 0.5)
  const group = useRef<Group>(null)
  const clock = useRef(0)
  useFrame((_, delta) => {
    const node = group.current
    if (node === null || routed === 0) return
    clock.current += Math.min(delta, 0.05)
    const leg = DWELL + MOVE
    const cycle = clock.current % (leg * routed)
    const from = Math.floor(cycle / leg)
    const local = cycle - from * leg
    const to = (from + 1) % routed
    const a = track.stationT[from] ?? 0
    const b = to === 0 ? a : (track.stationT[to] ?? a)
    const t = local < DWELL ? a : a + (b - a) * ease((local - DWELL) / MOVE)
    const point = track.curve.getPoint(t)
    const hop = local < DWELL ? 0 : Math.sin(((local - DWELL) / MOVE) * Math.PI) * 0.18
    node.position.set(point.x, 0.05 + hop, point.z)
    node.rotation.y += delta * 0.6
    node.visible = focus === null || focus === from
  })
  return (
    <group ref={group}>
      <PartModel geometry={geometry} kit={kit} size={0.42} />
    </group>
  )
}
