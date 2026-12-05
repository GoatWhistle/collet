"use client"

import { useMemo } from "react"
import { buildProfile } from "@/components/three/part/part-profile"
import type { PartGeometry } from "@/components/three/part/part-solid"
import { finishedState } from "@/components/three/part/stage-plan"
import { PartDrawing } from "./part-drawing"

export interface GeometryDrawingProps {
  readonly geometry: PartGeometry
  readonly label: string
  readonly dims?: boolean
  readonly className?: string
}

export function GeometryDrawing({ geometry, label, dims = true, className }: GeometryDrawingProps) {
  const profile = useMemo(() => buildProfile(geometry), [geometry])
  const state = useMemo(() => finishedState(profile), [profile])
  return (
    <PartDrawing profile={profile} state={state} label={label} dims={dims} className={className} />
  )
}
