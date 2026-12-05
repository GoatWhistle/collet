"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useRef } from "react"
import { PerspectiveCamera, Vector3 } from "three"
import type { StageData } from "./stages"

export interface DirectorProps {
  readonly stages: readonly StageData[]
  readonly span: number
  readonly focus: number | null
}

export const PANEL_BREAKPOINT = 768
const PANEL_SHIFT = 216
const STRIP_SHIFT = 44

export function Director({ stages, span, focus }: DirectorProps) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const pointer = useThree((state) => state.pointer)
  const look = useRef(new Vector3(0, 1, 0))
  const goal = useRef(new Vector3())
  const target = useRef(new Vector3())
  useFrame((state, delta) => {
    const stage = focus === null ? undefined : stages[focus]
    const fov = camera instanceof PerspectiveCamera ? camera.fov : 30
    const tangent = Math.tan(((fov / 2) * Math.PI) / 180)
    const aspect = size.width / Math.max(size.height, 1)
    const wide = size.width >= PANEL_BREAKPOINT
    let distance = 6.4
    if (stage === undefined) {
      distance = Math.max((span / 2 + 0.4) / (tangent * aspect), 3.6 / tangent, 6)
      target.current.set(0, 0.95, 0)
      goal.current.set(
        Math.sin(state.clock.elapsedTime * 0.08) * span * 0.03,
        0.95 + distance * 0.2,
        distance * 0.98,
      )
    } else {
      const [x] = stage.position
      distance = wide ? 6.4 : 7.4
      target.current.set(x, 1.2, 0)
      goal.current.set(x + 0.5, 2.05, distance)
    }
    const unit = (2 * distance * tangent) / Math.max(size.height, 1)
    const side = stage !== undefined && wide ? PANEL_SHIFT * unit : 0
    const lift = wide ? STRIP_SHIFT * unit : 0
    target.current.x += side
    goal.current.x += side + pointer.x * 0.3
    target.current.y -= lift
    goal.current.y += pointer.y * 0.15 - lift
    const step = 1 - Math.exp(-2.6 * Math.min(delta, 0.05))
    camera.position.lerp(goal.current, step)
    look.current.lerp(target.current, step)
    camera.lookAt(look.current)
  })
  return null
}
