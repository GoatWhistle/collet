"use client"

import { OrbitControls } from "@react-three/drei"
import { useThree } from "@react-three/fiber"
import { type ReactNode, useLayoutEffect } from "react"
import {
  CUTTER_SHAPES,
  Floor,
  SceneCanvas,
  ToolModel,
  type ToolShape,
  useKit,
} from "@/components/three"
import { TOOL_FIT } from "./tool-tile"

export interface ToolStageProps {
  readonly shape: ToolShape
  readonly diameter: number | null
  readonly length: number | null
  readonly label: string
  readonly fallback: ReactNode
}

type SceneProps = Pick<ToolStageProps, "shape" | "diameter" | "length">

const VIEW = {
  cutter: [2.8, 1.2, 5.2],
  other: [2.5, 2.4, 4.6],
} as const satisfies Record<string, readonly [number, number, number]>

function Scene({ shape, diameter, length }: SceneProps) {
  const kit = useKit(0, 0.05)
  const cutter = CUTTER_SHAPES.includes(shape)
  const camera = useThree((state) => state.camera)
  useLayoutEffect(() => {
    const [x, y, z] = VIEW[cutter ? "cutter" : "other"]
    camera.position.set(x, y, z)
  }, [camera, cutter])
  return (
    <>
      <group rotation-z={cutter ? 0.16 : 0}>
        <group scale={TOOL_FIT[shape] ?? 1}>
          <ToolModel shape={shape} kit={kit} diameter={diameter} length={length} />
        </group>
      </group>
      <Floor size={16} cell={0.25} y={-1.4} />
      <OrbitControls
        target={[0, 0, 0]}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.8}
        minDistance={2.4}
        maxDistance={11}
        minPolarAngle={0.15}
        maxPolarAngle={1.5}
      />
    </>
  )
}

export function ToolStage({ shape, diameter, length, label, fallback }: ToolStageProps) {
  const cutter = CUTTER_SHAPES.includes(shape)
  return (
    <SceneCanvas
      camera={{ position: VIEW[cutter ? "cutter" : "other"], fov: 30 }}
      fallback={fallback}
      label={label}
    >
      <Scene shape={shape} diameter={diameter} length={length} />
    </SceneCanvas>
  )
}
