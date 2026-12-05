"use client"

import { useFrame } from "@react-three/fiber"
import { type RefObject, useRef } from "react"
import type { Group } from "three"
import { type PartGeometry, PartModel, useKit } from "@/components/three"
import { PART_HOME, TRAVEL_SIZE } from "./stage-layout"
import type { Travel } from "./stage-machine"
import { approach, type Station, type TravelPose, travelPose } from "./stage-motion"

export interface StagePartProps {
  readonly geometry: PartGeometry
  readonly wide: boolean
  readonly building: boolean
  readonly stations: readonly Station[]
  readonly travel: RefObject<Travel>
  readonly calm: boolean
}

export function StagePart({ geometry, wide, building, stations, travel, calm }: StagePartProps) {
  const kit = useKit(0, building ? 0.5 : 0.08)
  const outer = useRef<Group>(null)
  const turn = useRef<Group>(null)
  const state = useRef({ appear: 0, size: 0, clock: 0, twist: Math.PI * 1.25 })
  const pose = useRef<TravelPose>({ x: 0, y: 0, z: 0, active: null })

  const moving = building && stations.length > 0
  const home = wide ? PART_HOME.wide : PART_HOME.close
  const goalSize = moving ? TRAVEL_SIZE : home.size
  const rate = moving ? 14 : 3.5
  const turnRate = moving ? 1.4 : calm ? 0.08 : 0.32

  useFrame((_, delta) => {
    const group = outer.current
    const spin = turn.current
    if (group === null || spin === null) return
    const dt = Math.min(delta, 0.05)
    const s = state.current
    const p = pose.current
    s.appear = approach(s.appear, 1, 3.2, dt)
    s.size = approach(s.size, goalSize, 4, dt)
    s.twist *= Math.exp(-2.6 * dt)
    s.clock = moving ? s.clock + dt : 0
    if (moving) travelPose(stations, s.clock, p)
    else {
      p.x = home.position[0]
      p.y = 0
      p.z = home.position[2]
      p.active = null
    }
    travel.current.active = p.active
    group.position.x = approach(group.position.x, p.x, rate, dt)
    group.position.y = approach(group.position.y, p.y + 0.6 * (1 - s.appear), rate, dt)
    group.position.z = approach(group.position.z, p.z, rate, dt)
    group.scale.setScalar(Math.max(s.size * s.appear, 0.001))
    group.rotation.y = s.twist
    spin.rotation.y += dt * turnRate
  })

  return (
    <group ref={outer} scale={0.001} position-y={0.6}>
      <group ref={turn}>
        <PartModel geometry={geometry} kit={kit} size={1} />
      </group>
    </group>
  )
}
