"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useRef } from "react"
import { Vector3 } from "three"

export interface RigProps {
  readonly target?: readonly [number, number, number]
  readonly sway?: number
  readonly follow?: number
}

export function Rig({ target = [0, 0, 0], sway = 0.25, follow = 0.6 }: RigProps) {
  const camera = useThree((state) => state.camera)
  const pointer = useThree((state) => state.pointer)
  const base = useRef<Vector3 | null>(null)
  const look = useRef(new Vector3())
  useFrame((state, delta) => {
    if (base.current === null) base.current = camera.position.clone()
    const t = state.clock.elapsedTime
    const goal = base.current
      .clone()
      .add(new Vector3(Math.sin(t * 0.15) * sway + pointer.x * follow, pointer.y * follow * 0.4, 0))
    camera.position.lerp(goal, 1 - Math.exp(-2 * Math.min(delta, 0.05)))
    look.current.set(target[0], target[1], target[2])
    camera.lookAt(look.current)
  })
  return null
}
