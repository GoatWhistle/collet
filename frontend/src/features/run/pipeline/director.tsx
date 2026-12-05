"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useRef } from "react"
import { PerspectiveCamera, Vector3 } from "three"
import type { StationData } from "./stations"

export interface DirectorProps {
  readonly stations: readonly StationData[]
  readonly span: number
  readonly focus: number | null
}

const FOCUS_OFFSET = new Vector3(3.0, 3.4, 8.6)

export function Director({ stations, span, focus }: DirectorProps) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const pointer = useThree((state) => state.pointer)
  const look = useRef(new Vector3(0, 1, 0))
  const goal = useRef(new Vector3())
  const target = useRef(new Vector3())
  useFrame((state, delta) => {
    const station = focus === null ? undefined : stations[focus]
    if (station === undefined) {
      const fov = camera instanceof PerspectiveCamera ? camera.fov : 32
      const aspect = size.width / Math.max(size.height, 1)
      const half = Math.atan(Math.tan(((fov / 2) * Math.PI) / 180) * aspect)
      const distance = Math.max((span / 2 / Math.tan(half)) * 0.95, 9)
      const depth = (stations[Math.floor(stations.length / 2)]?.position[2] ?? 0) * 0.6
      target.current.set(0, -0.6, depth)
      goal.current.set(
        Math.sin(state.clock.elapsedTime * 0.08) * span * 0.04,
        distance * 0.42,
        depth + distance * 0.9,
      )
    } else {
      const [x, y, z] = station.position
      target.current.set(x + 0.2, y + 0.75, z + 0.4)
      goal.current.set(x, y, z).add(FOCUS_OFFSET)
    }
    goal.current.x += pointer.x * 0.35
    goal.current.y += pointer.y * 0.2
    const step = 1 - Math.exp(-2.6 * Math.min(delta, 0.05))
    camera.position.lerp(goal.current, step)
    look.current.lerp(target.current, step)
    camera.lookAt(look.current)
  })
  return null
}
