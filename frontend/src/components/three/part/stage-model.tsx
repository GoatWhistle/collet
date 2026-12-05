"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import type { ShaderMaterial } from "three"
import { createStageTone, edgeMaterial, metalMaterial, type StageTone } from "../materials/metal"
import type { PartProfile } from "./part-profile"
import type { StageMesh } from "./stage-mesh"

export interface StageLook {
  readonly tone: StageTone
  readonly metal: ShaderMaterial
  readonly mirror: ShaderMaterial
  readonly edge: ShaderMaterial
}

export interface StageLookGoal {
  readonly dim: number
  readonly glow: number
  readonly fresh: number
  readonly trace: number
}

const EASE = 7

export function useStageLook(span: number, goal: StageLookGoal): StageLook {
  const look = useMemo(() => {
    const tone = createStageTone()
    return {
      tone,
      metal: metalMaterial(tone, span),
      mirror: metalMaterial(tone, span, true),
      edge: edgeMaterial(tone),
    }
  }, [span])
  useEffect(
    () => () => {
      look.metal.dispose()
      look.mirror.dispose()
      look.edge.dispose()
    },
    [look],
  )
  useFrame((_, delta) => {
    const step = 1 - Math.exp(-EASE * Math.min(delta, 0.05))
    const { tone } = look
    tone.dim.value += (goal.dim - tone.dim.value) * step
    tone.glow.value += (goal.glow - tone.glow.value) * step
    tone.fresh.value += (goal.fresh - tone.fresh.value) * step
    tone.trace.value += (goal.trace - tone.trace.value) * step
  })
  return look
}

export function profileSpan(profile: PartProfile): number {
  const [x0, y0, x1, y1] = profile.bounds
  return Math.max(x1 - x0, y1 - y0, profile.top - profile.base, 1)
}

export interface StageModelProps {
  readonly mesh: StageMesh
  readonly profile: PartProfile
  readonly look: StageLook
  readonly size: number
  readonly mirror?: boolean
}

export function StageModel({ mesh, profile, look, size, mirror = false }: StageModelProps) {
  const scale = size / profileSpan(profile)
  const [x0, y0, x1, y1] = profile.bounds
  const center: [number, number, number] = [
    -(x0 + x1) / 2,
    -(y0 + y1) / 2,
    -(profile.base + profile.top) / 2,
  ]
  return (
    <group scale={scale} rotation-x={-Math.PI / 2}>
      <group position={center}>
        <mesh
          geometry={mesh.solid}
          material={mirror ? look.mirror : look.metal}
          renderOrder={mirror ? -3 : 0}
        />
        {!mirror && <lineSegments geometry={mesh.edges} material={look.edge} renderOrder={1} />}
      </group>
    </group>
  )
}
