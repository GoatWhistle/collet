"use client"

import { PerspectiveCamera } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { Vector3 } from "three"

export interface TileCameraProps {
  readonly distance: number
  readonly height: number
  readonly target: number
  readonly hot: boolean
  readonly angle?: number
  readonly fov?: number
}

export function TileCamera({
  distance,
  height,
  target,
  hot,
  angle = 0.65,
  fov = 30,
}: TileCameraProps) {
  const look = useMemo(() => new Vector3(0, target, 0), [target])
  const zoom = useRef(0)
  useFrame((state, delta) => {
    zoom.current += ((hot ? 1 : 0) - zoom.current) * (1 - Math.exp(-5 * Math.min(delta, 0.05)))
    const sway = angle + Math.sin(state.clock.elapsedTime * 0.18) * 0.12 + zoom.current * 0.12
    const reach = distance * (1 - zoom.current * 0.08)
    state.camera.position.set(Math.sin(sway) * reach, height, Math.cos(sway) * reach)
    state.camera.lookAt(look)
  })
  return <PerspectiveCamera makeDefault fov={fov} position={[0, height, distance]} />
}
