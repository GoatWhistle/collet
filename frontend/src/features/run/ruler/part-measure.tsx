"use client"

import { useMemo } from "react"
import { Floor } from "@/components/three"
import type { PartProfile, StageMesh } from "@/components/three/part"
import { footprintOf, rulerGrid } from "./footprint"
import { PartRuler } from "./part-ruler"

export interface PartMeasureProps {
  readonly profile: PartProfile | undefined
  readonly mesh: StageMesh | undefined
  readonly scale: number
  readonly lift: number
  readonly turned: boolean
  readonly flipped: boolean
  readonly faces: readonly string[] | null
}

export function PartMeasure(props: PartMeasureProps) {
  const { profile, mesh, scale, turned, flipped } = props
  const foot = useMemo(
    () => (profile === undefined ? null : footprintOf(profile, mesh)),
    [profile, mesh],
  )
  const grid = useMemo(
    () =>
      profile === undefined || foot === null
        ? null
        : rulerGrid(profile, foot, scale, turned, flipped),
    [profile, foot, scale, turned, flipped],
  )
  if (profile === undefined || foot === null || grid === null)
    return <Floor size={24} cell={0.25} />
  return (
    <>
      <Floor size={24} cell={grid.cell} origin={grid.origin} major={2} />
      <PartRuler {...props} profile={profile} foot={foot} grid={grid} />
    </>
  )
}
