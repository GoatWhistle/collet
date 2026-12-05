"use client"

import type { ThreeEvent } from "@react-three/fiber"
import { useCallback, useMemo, useState } from "react"
import { Mesh } from "three"
import type { PartProfile, StageMesh } from "@/components/three/part"
import { footprintOf } from "./footprint"
import { type Picked, pickAt } from "./hover-pick"

export interface Hovered {
  readonly picked: Picked
  readonly at: readonly [number, number, number]
}

export interface PartHover {
  readonly hovered: Hovered | null
  readonly onPointerMove: (event: ThreeEvent<PointerEvent>) => void
  readonly onPointerOut: () => void
}

export function usePartHover(
  profile: PartProfile | undefined,
  mesh: StageMesh | undefined,
): PartHover {
  const [hovered, setHovered] = useState<Hovered | null>(null)
  const foot = useMemo(
    () => (profile === undefined ? null : footprintOf(profile, mesh)),
    [profile, mesh],
  )
  const onPointerMove = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      if (!(event.object instanceof Mesh) || !event.face || profile === undefined || foot === null)
        return
      event.stopPropagation()
      const local = event.object.worldToLocal(event.point.clone())
      const picked = pickAt(profile, foot, local, event.face.normal)
      const at = [event.point.x, event.point.y, event.point.z] as const
      setHovered((current) => (current?.picked.key === picked.key ? current : { picked, at }))
    },
    [profile, foot],
  )
  const onPointerOut = useCallback(() => setHovered(null), [])
  return { hovered, onPointerMove, onPointerOut }
}
