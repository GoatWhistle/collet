"use client"

import { OrbitControls } from "@react-three/drei"
import { useThree } from "@react-three/fiber"
import { useLayoutEffect } from "react"
import { GeometryDrawing } from "@/components/drawing"
import { Floor, type PartGeometry, PartModel, SceneCanvas } from "@/components/three"
import { Turntable } from "./turntable"
import { usePartKit } from "./use-part-kit"

export interface PartStageProps {
  readonly geometry: PartGeometry
  readonly label: string
}

function Scene({ geometry }: { readonly geometry: PartGeometry }) {
  const kit = usePartKit(0, 0.1)
  const camera = useThree((state) => state.camera)
  const narrow = useThree((state) => state.size.width < state.size.height * 1.1)
  useLayoutEffect(() => {
    const reach = narrow ? 1.15 : 1
    camera.position.set(3.6 * reach, 3.1 * reach, 4.8 * reach)
  }, [camera, narrow])
  return (
    <>
      <Turntable speed={0}>
        <PartModel geometry={geometry} kit={kit} size={2.5} />
      </Turntable>
      <Floor size={22} cell={0.2} />
      <OrbitControls
        target={[0, 0.15, 0]}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.5}
        minDistance={2.6}
        maxDistance={11}
        minPolarAngle={0.2}
        maxPolarAngle={1.45}
      />
    </>
  )
}

export function PartStage({ geometry, label }: PartStageProps) {
  return (
    <SceneCanvas
      camera={{ position: [3.4, 3, 4.4], fov: 34 }}
      fallback={
        <div className="absolute inset-0 px-6 pt-16 pb-8 md:px-12">
          <GeometryDrawing geometry={geometry} label={label} />
        </div>
      }
      label={label}
    >
      <Scene geometry={geometry} />
    </SceneCanvas>
  )
}
