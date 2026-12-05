"use client"

import type { ThreeEvent } from "@react-three/fiber"
import { useCallback, useMemo, useState } from "react"
import { Mesh, Vector3 } from "three"
import type { PartProfile, StageMesh } from "@/components/three/part"
import { footprintOf } from "./footprint"
import { type Picked, pickAt } from "./hover-pick"

export interface Hovered {
  readonly picked: Picked
}

export interface PartHover {
  readonly hovered: Hovered | null
  readonly point: Vector3
  readonly onPointerMove: (event: ThreeEvent<PointerEvent>) => void
  readonly onPointerOut: () => void
}

export function usePartHover(
  profile: PartProfile | undefined,
  mesh: StageMesh | undefined,
): PartHover {
  const [hovered, setHovered] = useState<Hovered | null>(null)
  const point = useMemo(() => new Vector3(), [])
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
      point.copy(event.point)
      setHovered((current) => (current?.picked.key === picked.key ? current : { picked }))
    },
    [profile, foot, point],
  )
  const onPointerOut = useCallback(() => setHovered(null), [])
  return { hovered, point, onPointerMove, onPointerOut }
}
