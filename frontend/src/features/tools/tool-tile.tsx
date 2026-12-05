"use client"

import { View } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { type ReactNode, useRef } from "react"
import type { Group } from "three"
import { CUTTER_SHAPES, Floor, ToolModel, type ToolShape, useKit } from "@/components/three"
import { TileCamera } from "./tile-camera"

export interface ToolTileProps {
  readonly shape: ToolShape
  readonly diameter: number | null
  readonly length: number | null
  readonly hot: boolean
  readonly dim: boolean
  readonly phase: number
}

export const TOOL_FIT: Partial<Record<ToolShape, number>> = {
  caliper: 0.78,
  vise: 0.74,
  boreGauge: 0.84,
  scraper: 1.25,
  tray: 0.9,
  clamps: 0.9,
  lens: 0.92,
}

function Spin({
  hot,
  phase,
  children,
}: {
  readonly hot: boolean
  readonly phase: number
  readonly children: ReactNode
}) {
  const group = useRef<Group>(null)
  const rate = useRef(0.4)
  const life = useRef(-phase * 0.08)
  useFrame((_, delta) => {
    const node = group.current
    if (node === null) return
    const step = Math.min(delta, 0.05)
    rate.current += ((hot ? 2.8 : 0.4) - rate.current) * (1 - Math.exp(-3 * step))
    life.current = Math.min(1, life.current + step * 1.5)
    const k = 1 - (1 - Math.max(0, life.current)) ** 3
    node.rotation.y += step * rate.current
    node.scale.setScalar(0.001 + k)
  })
  return (
    <group ref={group} rotation-y={phase}>
      {children}
    </group>
  )
}

function Scene({ shape, diameter, length, hot, dim, phase }: ToolTileProps) {
  const kit = useKit(dim ? 0.45 : 0, hot ? 0.6 : 0.05)
  const cutter = CUTTER_SHAPES.includes(shape)
  return (
    <>
      <TileCamera
        distance={cutter ? 5.9 : 5.2}
        height={cutter ? 1.2 : 2.4}
        target={0}
        hot={hot}
        angle={0.5}
      />
      <group rotation-z={cutter ? 0.16 : 0}>
        <Spin hot={hot} phase={phase}>
          <group scale={TOOL_FIT[shape] ?? 1}>
            <ToolModel shape={shape} kit={kit} diameter={diameter} length={length} />
          </group>
        </Spin>
      </group>
      <Floor size={8} cell={0.25} y={-1.4} />
    </>
  )
}

export function ToolTile(props: ToolTileProps) {
  return (
    <View className="absolute inset-0">
      <Scene {...props} />
    </View>
  )
}
