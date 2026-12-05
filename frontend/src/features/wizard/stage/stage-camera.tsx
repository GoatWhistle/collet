"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useRef } from "react"
import { Vector3 } from "three"
import { shotFor } from "./stage-layout"

export interface StageCameraProps {
  readonly step: number
  readonly count: number
  readonly building: boolean
}

export function StageCamera({ step, count, building }: StageCameraProps) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const pointer = useThree((state) => state.pointer)
  const look = useRef(new Vector3(0, 0.45, 0))
  const goal = useRef(new Vector3())
  const aim = useRef(new Vector3())
  const shot = shotFor(step, size.width / Math.max(size.height, 1), count)

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const ease = 1 - Math.exp(-2.4 * Math.min(delta, 0.05))
    const orbit = building ? Math.sin(t * 0.35) * 1.6 : Math.sin(t * 0.12) * 0.3
    goal.current.set(
      shot.position[0] + orbit + pointer.x * 0.5,
      shot.position[1] + pointer.y * 0.25,
      shot.position[2],
    )
    aim.current.set(shot.target[0], shot.target[1], shot.target[2])
    camera.position.lerp(goal.current, ease)
    look.current.lerp(aim.current, ease)
    camera.lookAt(look.current)
  })
  return null
}
