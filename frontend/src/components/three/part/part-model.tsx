"use client"

import { useEffect, useMemo } from "react"
import { Color, LineBasicMaterial } from "three"
import type { MaterialKit } from "../materials/kit"
import { scenePalette } from "../materials/palette"
import { surfaceMaterial } from "../materials/surfaces"
import { buildPartSolid, disposeSolid, type PartGeometry, partSpan } from "./part-solid"

export interface PartModelProps {
  readonly geometry: PartGeometry
  readonly kit: MaterialKit
  readonly size: number
  readonly faces?: ReadonlySet<string>
  readonly lift?: number
}

const NO_FACES: ReadonlySet<string> = new Set()

export function PartModel({ geometry, kit, size, faces = NO_FACES, lift = 0 }: PartModelProps) {
  const feature = useMemo(
    () => surfaceMaterial(kit.tone, "signal", { rough: 0.3, metal: 0.4, emissive: 0.45 }),
    [kit],
  )
  const edge = useMemo(() => {
    const palette = scenePalette()
    return new LineBasicMaterial({
      color: new Color(palette.background),
      transparent: true,
      opacity: 0.55,
    })
  }, [])
  const solid = useMemo(
    () => buildPartSolid(geometry, faces, { body: kit.aluminum, feature, edge }),
    [geometry, faces, kit, feature, edge],
  )
  useEffect(() => () => disposeSolid(solid), [solid])
  useEffect(
    () => () => {
      feature.dispose()
      edge.dispose()
    },
    [feature, edge],
  )
  const scale = size / partSpan(geometry)
  const low = geometry.box.low
  const high = geometry.box.high
  const center: [number, number, number] = [
    -((low[0] ?? 0) + (high[0] ?? 0)) / 2,
    -((low[1] ?? 0) + (high[1] ?? 0)) / 2,
    -(low[2] ?? 0),
  ]
  return (
    <group position-y={lift} scale={scale} rotation-x={-Math.PI / 2}>
      <primitive object={solid} position={center} />
    </group>
  )
}
