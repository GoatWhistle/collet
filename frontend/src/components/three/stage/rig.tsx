"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useRef } from "react"
import { Vector3 } from "three"

export interface RigProps {
  readonly target?: readonly [number, number, number]
  readonly sway?: number
  readonly follow?: number
  readonly narrow?: number
}

export function Rig({ target = [0, 0, 0], sway = 0.25, follow = 0.6, narrow = 1 }: RigProps) {
  const camera = useThree((state) => state.camera)
  const pointer = useThree((state) => state.pointer)
  const size = useThree((state) => state.size)
  const base = useRef<Vector3 | null>(null)
  const look = useRef(new Vector3())
  const goal = useRef(new Vector3())
  useFrame((state, delta) => {
    if (base.current === null) base.current = camera.position.clone()
    const t = state.clock.elapsedTime
    const aspect = size.width / Math.max(size.height, 1)
    const blend = Math.min(1, Math.max(0, (aspect - 0.7) / 0.7))
    const reach = narrow + (1 - narrow) * blend * blend * (3 - 2 * blend)
    look.current.set(target[0], target[1], target[2])
    goal.current.copy(base.current).sub(look.current).multiplyScalar(reach).add(look.current)
    goal.current.x += Math.sin(t * 0.15) * sway + pointer.x * follow
    goal.current.y += pointer.y * follow * 0.4
    camera.position.lerp(goal.current, 1 - Math.exp(-2 * Math.min(delta, 0.05)))
    camera.lookAt(look.current)
  })
  return null
}
