"use client"

import { useFrame } from "@react-three/fiber"
import { type RefObject, useEffect, useMemo, useRef } from "react"
import type { Group } from "three"
import { type MachineKind, MachineModel } from "@/components/three"
import { createKit, disposeKit } from "@/components/three/materials/kit"
import type { Slot } from "./stage-layout"
import { approach } from "./stage-motion"

export interface Travel {
  active: string | null
}

export interface StageMachineProps {
  readonly id: string
  readonly kind: MachineKind
  readonly slot: Slot
  readonly order: number
  readonly selected: boolean
  readonly focused: boolean
  readonly visible: boolean
  readonly travel: RefObject<Travel>
}

const HIDDEN_Y = -3.2

export function StageMachine({
  id,
  kind,
  slot,
  order,
  selected,
  focused,
  visible,
  travel,
}: StageMachineProps) {
  const kit = useMemo(() => createKit(), [])
  useEffect(() => () => disposeKit(kit), [kit])
  const root = useRef<Group>(null)
  const shown = useRef(0)
  const since = useRef(0)

  const lift = selected ? 0 : -0.35
  const dimGoal = selected ? 0 : 0.62
  const baseGlow = focused ? 0.7 : selected ? 0.12 : 0
  const delay = order * 0.07

  useFrame((_, delta) => {
    const group = root.current
    if (group === null) return
    const dt = Math.min(delta, 0.05)
    since.current = visible ? since.current + dt : 0
    const due = Number(visible && since.current > delay)
    shown.current = approach(shown.current, due, 9 - 4.5 * due, dt)
    group.position.set(slot.x, HIDDEN_Y * (1 - shown.current) + lift * shown.current, slot.z)
    group.scale.setScalar(0.6 + 0.4 * shown.current)
    group.visible = shown.current > 0.01
    const glow = travel.current.active === id ? 1 : baseGlow
    kit.tone.dim.value = approach(kit.tone.dim.value, dimGoal, 7, dt)
    kit.tone.glow.value = approach(kit.tone.glow.value, glow, 7, dt)
  })

  return (
    <group ref={root} rotation-y={slot.angle} visible={false}>
      <MachineModel kind={kind} kit={kit} animate={selected} phase={order * 1.7} />
    </group>
  )
}
