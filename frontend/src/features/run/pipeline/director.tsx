"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useRef } from "react"
import { PerspectiveCamera, Vector3 } from "three"
import { STAGE_FRONT, type StageGrid } from "./stages"

export interface DirectorProps {
  readonly grid: StageGrid
  readonly focus: number | null
}

export const PANEL_BREAKPOINT = 768
const PANEL_SHIFT = 216
const STRIP_SHIFT = 44
const ELEVATION = 0.6
const PART_HEIGHT = 2.5

export function Director({ grid, focus }: DirectorProps) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const pointer = useThree((state) => state.pointer)
  const look = useRef(new Vector3(0, 1, 0))
  const goal = useRef(new Vector3())
  const target = useRef(new Vector3())
  useFrame((state, delta) => {
    const place = focus === null ? undefined : grid.places[focus]
    const fov = camera instanceof PerspectiveCamera ? camera.fov : 30
    const tangent = Math.tan(((fov / 2) * Math.PI) / 180)
    const aspect = size.width / Math.max(size.height, 1)
    const wide = size.width >= PANEL_BREAKPOINT
    let distance = wide ? 7.6 : 8.4
    if (place === undefined) {
      const across = (grid.width / 2 + 0.2) / (tangent * aspect) + grid.depth * 0.38
      const along = (PART_HEIGHT + grid.depth * Math.sin(ELEVATION) + 1.2) / (2 * tangent)
      distance = Math.max(across, along, 6)
      target.current.set(0, 0.9, -grid.depth / 2)
      goal.current.set(
        Math.sin(state.clock.elapsedTime * 0.08) * grid.width * 0.02,
        0.9 + distance * Math.sin(ELEVATION),
        -grid.depth / 2 + distance * Math.cos(ELEVATION),
      )
    } else {
      target.current.set(place[0], 1.2, STAGE_FRONT)
      goal.current.set(place[0] + 0.5, 2.6, STAGE_FRONT + distance)
    }
    const unit = (2 * distance * tangent) / Math.max(size.height, 1)
    const side = place !== undefined && wide ? PANEL_SHIFT * unit : 0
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
