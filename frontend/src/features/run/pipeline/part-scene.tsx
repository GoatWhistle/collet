"use client"

import { OrbitControls } from "@react-three/drei"
import { useFrame, useThree } from "@react-three/fiber"
import { useRef } from "react"
import { type Group, PerspectiveCamera } from "three"
import { ContactShadow, Floor } from "@/components/three"
import { profileSpan, StageModel, useStageLook } from "@/components/three/part"
import { PartRuler } from "../ruler/part-ruler"
import type { StageData, StageLayout } from "./stages"
import type { StageSolids } from "./use-stage-solids"

const SIZE = 2.6

function approach(current: number, goal: number, delta: number, rate: number): number {
  return current + (goal - current) * (1 - Math.exp(-rate * Math.min(delta, 0.05)))
}

function ViewShift({ inset }: { readonly inset: number }) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const shift = useRef(0)
  useFrame((_, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return
    shift.current = approach(shift.current, inset, delta, 6)
    const offset = Math.round(shift.current)
    const full = size.width + offset
    const aspect = full / Math.max(size.height, 1)
    if (offset === 0) {
      if (camera.view?.enabled === true || camera.aspect !== aspect) {
        camera.aspect = aspect
        camera.clearViewOffset()
      }
      return
    }
    const view = camera.view
    if (view?.enabled === true && view.fullWidth === full && camera.aspect === aspect) return
    camera.aspect = aspect
    camera.setViewOffset(full, size.height, offset, 0, size.width, size.height)
  })
  return null
}

export interface PartSceneProps {
  readonly stage: StageData | undefined
  readonly layout: StageLayout
  readonly solids: StageSolids | null
  readonly focused: boolean
  readonly inset: number
}

export function PartScene({ stage, layout, solids, focused, inset }: PartSceneProps) {
  const changed = stage === undefined ? false : (solids?.states[stage.shape]?.changed ?? false)
  const look = useStageLook(layout.span, {
    dim: stage?.kind === "blocked" ? 0.5 : 0,
    glow: 0,
    fresh: focused && changed && stage?.kind !== "blocked" ? 1 : 0,
    trace: focused && stage?.traced === true ? 1 : 0,
  })
  const pose = useRef<Group>(null)
  const shown = useRef<number | null>(null)
  useFrame((_, delta) => {
    const node = pose.current
    if (node === null || stage === undefined) return
    if (shown.current !== stage.shape) {
      if (shown.current !== null) node.scale.setScalar(0.94)
      shown.current = stage.shape
    }
    node.scale.setScalar(approach(node.scale.x, 1, delta, 9))
    node.rotation.z = approach(node.rotation.z, stage.flipped ? Math.PI : 0, delta, 5)
  })
  const mesh = stage === undefined ? undefined : solids?.meshes[stage.shape]
  const profile = solids?.profile
  const scale = profile === undefined ? 1 : SIZE / profileSpan(profile)
  const lift = profile === undefined ? 0.3 : ((profile.top - profile.base) * scale) / 2 + 0.05
  return (
    <>
      {mesh !== undefined && profile !== undefined && (
        <group position-y={lift}>
          <group ref={pose}>
            <group rotation-y={layout.turned ? Math.PI / 2 : 0}>
              <StageModel mesh={mesh} profile={profile} look={look} size={SIZE} />
            </group>
          </group>
        </group>
      )}
      {profile !== undefined && (
        <PartRuler
          profile={profile}
          scale={scale}
          turned={layout.turned}
          flipped={stage?.flipped === true}
          faces={focused ? (stage?.faces ?? []) : null}
        />
      )}
      <ContactShadow size={[SIZE * 1.3, SIZE * 1.3]} soft={0.5} strength={0.7} />
      <Floor size={24} cell={0.25} />
      <OrbitControls
        target={[0, lift, 0]}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        autoRotate={!focused}
        autoRotateSpeed={0.4}
        minDistance={3}
        maxDistance={12}
        minPolarAngle={0.15}
        maxPolarAngle={1.45}
      />
      <ViewShift inset={inset} />
    </>
  )
}
