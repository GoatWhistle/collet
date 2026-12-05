"use client"

import { useEffect, useMemo } from "react"
import type { MaterialKit } from "../materials/kit"
import { edgeMaterial, metalMaterial } from "../materials/metal"
import { buildProfile } from "./part-profile"
import { type PartGeometry, partSpan } from "./part-solid"
import { buildStageMesh } from "./stage-mesh"
import { type StageLook, StageModel } from "./stage-model"
import { blankBox, finishedState } from "./stage-plan"

export interface PartModelProps {
  readonly geometry: PartGeometry
  readonly kit: MaterialKit
  readonly size: number
  readonly lift?: number
}

export function PartModel({ geometry, kit, size, lift = 0 }: PartModelProps) {
  const profile = useMemo(() => buildProfile(geometry), [geometry])
  const mesh = useMemo(() => {
    const state = finishedState(profile)
    return buildStageMesh(profile, state, state, blankBox(profile, null))
  }, [profile])
  const span = partSpan(geometry)
  const look = useMemo((): StageLook => {
    const tone = {
      dim: kit.tone.dim,
      glow: kit.tone.glow,
      fresh: { value: 0 },
      trace: { value: 0 },
    }
    const metal = metalMaterial(tone, span)
    return { tone, metal, mirror: metal, edge: edgeMaterial(tone) }
  }, [kit, span])
  useEffect(
    () => () => {
      mesh.solid.dispose()
      mesh.edges.dispose()
    },
    [mesh],
  )
  useEffect(
    () => () => {
      look.metal.dispose()
      look.edge.dispose()
    },
    [look],
  )
  const height = ((profile.top - profile.base) / span) * size
  return (
    <group position-y={lift + height / 2}>
      <StageModel mesh={mesh} profile={profile} look={look} size={size} />
    </group>
  )
}
