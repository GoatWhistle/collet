"use client"

import { useEffect, useMemo, useState } from "react"
import {
  blankBox,
  buildProfile,
  buildStageMesh,
  type PartGeometry,
  type PartProfile,
  planStages,
  type StageMesh,
  type StageState,
} from "@/components/three/part"
import type { RunReport } from "@/lib/api"
import { stageCuts } from "./stages"

export interface StageSolids {
  readonly profile: PartProfile
  readonly states: readonly StageState[]
  readonly meshes: readonly (StageMesh | undefined)[]
}

interface Plan {
  readonly profile: PartProfile
  readonly blank: ReturnType<typeof blankBox>
  readonly states: readonly StageState[]
}

function extend(plan: Plan, meshes: StageMesh[], budget: number): void {
  const started = performance.now()
  while (meshes.length < plan.states.length && performance.now() - started < budget) {
    const index = meshes.length
    const state = plan.states[index]
    if (state === undefined) return
    const reused = state.changed ? undefined : meshes[index - 1]
    meshes.push(
      reused ?? buildStageMesh(plan.profile, state, plan.states[index - 1] ?? null, plan.blank),
    )
  }
}

export function useStageSolids(
  geometry: PartGeometry | null,
  report: RunReport,
  build: boolean,
): StageSolids | null {
  const plan = useMemo((): Plan | null => {
    if (geometry === null) return null
    const profile = buildProfile(geometry)
    const { cuts, reserved } = stageCuts(report)
    const blank = report.task.blank_mm
    return {
      profile,
      blank: blankBox(profile, blank),
      states: planStages(profile, blank, cuts, reserved),
    }
  }, [geometry, report])
  const [built, setBuilt] = useState<{
    readonly plan: Plan | null
    readonly meshes: readonly (StageMesh | undefined)[]
  }>({ plan: null, meshes: [] })

  useEffect(() => {
    if (plan === null || !build) return
    const meshes: StageMesh[] = []
    let timer = 0
    const next = () => {
      extend(plan, meshes, 10)
      setBuilt({ plan, meshes: [...meshes] })
      if (meshes.length < plan.states.length) timer = window.setTimeout(next, 0)
    }
    timer = window.setTimeout(next, 0)
    return () => {
      window.clearTimeout(timer)
      for (const mesh of new Set(meshes)) {
        mesh.solid.dispose()
        mesh.edges.dispose()
      }
    }
  }, [plan, build])

  if (plan === null) return null
  return {
    profile: plan.profile,
    states: plan.states,
    meshes: built.plan === plan ? built.meshes : [],
  }
}
