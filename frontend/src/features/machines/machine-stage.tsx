"use client"

import { OrbitControls } from "@react-three/drei"
import { useThree } from "@react-three/fiber"
import { useLayoutEffect } from "react"
import { ModelImage } from "@/components/renders"
import {
  Floor,
  MACHINE_HEIGHT,
  type MachineKind,
  MachineModel,
  SceneCanvas,
  useKit,
} from "@/components/three"
import { Envelope } from "./envelope"

export interface MachineStageProps {
  readonly kind: MachineKind
  readonly capacity: readonly number[]
  readonly running: boolean
  readonly label: string
}

function Scene({ kind, capacity, running }: Omit<MachineStageProps, "label">) {
  const kit = useKit(running ? 0 : 0.3, 0.12)
  const target = MACHINE_HEIGHT[kind] * 0.45
  const camera = useThree((state) => state.camera)
  const narrow = useThree((state) => state.size.width < state.size.height * 1.1)
  useLayoutEffect(() => {
    const reach = narrow ? 1.5 : 1
    camera.position.set(5 * reach, 3.1 * reach, 6.2 * reach)
  }, [camera, narrow])
  return (
    <>
      <MachineModel kind={kind} kit={kit} animate={running} />
      <Envelope kind={kind} capacity={capacity} />
      <Floor size={24} cell={0.25} />
      <OrbitControls
        target={[0, target, 0]}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.35}
        minDistance={3.4}
        maxDistance={12}
        minPolarAngle={0.35}
        maxPolarAngle={1.42}
      />
    </>
  )
}

export function MachineStage({ label, ...props }: MachineStageProps) {
  return (
    <SceneCanvas
      camera={{ position: [4.6, 2.9, 5.6], fov: 34 }}
      fallback={
        <div className="relative size-full">
          <ModelImage
            name={`machine-${props.kind}`}
            label={label}
            priority
            className="p-10 md:p-16"
          />
        </div>
      }
      label={label}
      post
    >
      <Scene {...props} />
    </SceneCanvas>
  )
}
