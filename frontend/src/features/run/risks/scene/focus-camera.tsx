"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useRef } from "react"
import { Vector3 } from "three"

const HALF_FOV = (36 / 2) * (Math.PI / 180)

export interface FocusCameraProps {
  readonly halfWidth: number
  readonly focusX: number | null
  readonly inset: number
}

export function FocusCamera({ halfWidth, focusX, inset }: FocusCameraProps) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const pointer = useThree((state) => state.pointer)
  const look = useRef(new Vector3(0, 1, 0))
  const goal = useRef(new Vector3())
  const aim = useRef(new Vector3())
  useFrame((state, delta) => {
    const aspect = Math.max(size.width - inset, 1) / Math.max(size.height, 1)
    const fitWide = halfWidth / (Math.tan(HALF_FOV) * aspect)
    const fitTall = 2.2 / Math.tan(HALF_FOV)
    const overview = Math.max(fitWide, fitTall) * 1.32
    const tight = Math.min(1, Math.max(0, fitWide / fitTall - 1))
    const close = overview * 0.92 + (fitTall * 1.25 - overview * 0.92) * tight * 0.8
    const distance = focusX === null ? overview : close
    const follow = 0.2 + 0.65 * tight
    const shift = focusX === null ? 0 : focusX * follow
    const sway = Math.sin(state.clock.elapsedTime * 0.12) * 0.25
    const side = ((inset / 2) * 2 * distance * Math.tan(HALF_FOV)) / Math.max(size.height, 1)
    goal.current.set(shift + side + sway + pointer.x * 0.35, 1.2 + distance * 0.36, distance)
    aim.current.set((focusX === null ? 0 : focusX * (follow + 0.1)) + side, 0.9, 0)
    const step = 1 - Math.exp(-2.6 * Math.min(delta, 0.05))
    camera.position.lerp(goal.current, step)
    look.current.lerp(aim.current, step)
    camera.lookAt(look.current)
  })
  return null
}
