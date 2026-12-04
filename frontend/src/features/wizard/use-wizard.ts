"use client"

import { useCallback, useMemo, useReducer } from "react"
import type { CatalogMachine } from "@/lib/api"

export const STEPS = ["part", "task", "machines", "launch"] as const

export type StepId = (typeof STEPS)[number]

export type RunMode = "auto" | "interactive"

export interface PartChoice {
  readonly part_id: string
  readonly designation: string
  readonly has_task: boolean
}

interface State {
  readonly step: number
  readonly direction: 1 | -1
  readonly partId: string | null
  readonly useStored: boolean
  readonly taskFile: File | null
  readonly machineIds: readonly string[] | null
  readonly mode: RunMode
}

type Action =
  | { readonly type: "go"; readonly step: number }
  | { readonly type: "part"; readonly id: string; readonly hasTask: boolean }
  | { readonly type: "stored"; readonly value: boolean }
  | { readonly type: "file"; readonly file: File | null }
  | { readonly type: "machines"; readonly ids: readonly string[] }
  | { readonly type: "mode"; readonly mode: RunMode }

function reduce(state: State, action: Action): State {
  switch (action.type) {
    case "go":
      return { ...state, step: action.step, direction: action.step >= state.step ? 1 : -1 }
    case "part":
      if (action.id === state.partId) return state
      return { ...state, partId: action.id, useStored: action.hasTask }
    case "stored":
      return { ...state, useStored: action.value }
    case "file":
      return { ...state, taskFile: action.file }
    case "machines":
      return { ...state, machineIds: action.ids }
    case "mode":
      return { ...state, mode: action.mode }
  }
}

function initial(partId: string | null): State {
  return {
    step: partId === null ? 0 : 1,
    direction: 1,
    partId,
    useStored: true,
    taskFile: null,
    machineIds: null,
    mode: "auto",
  }
}

export function useWizard(
  presetPart: string | null,
  parts: readonly PartChoice[] | undefined,
  machines: readonly CatalogMachine[] | undefined,
) {
  const [state, dispatch] = useReducer(reduce, presetPart, initial)
  const part = parts?.find((item) => item.part_id === state.partId) ?? null
  const missingPart = parts !== undefined && state.partId !== null && part === null

  const selected = useMemo(() => {
    const known = new Set(machines?.map((machine) => machine.machine_id) ?? [])
    if (state.machineIds !== null) return state.machineIds.filter((id) => known.has(id))
    return machines?.filter((machine) => machine.available).map((m) => m.machine_id) ?? []
  }, [machines, state.machineIds])

  const useStored = part?.has_task === true && state.useStored
  const ready = [
    part !== null,
    part !== null && (useStored || state.taskFile !== null),
    selected.length > 0,
    true,
  ]
  const reachable = ready.findIndex((value) => !value)
  const furthest = reachable === -1 ? STEPS.length - 1 : reachable

  const go = useCallback((step: number) => dispatch({ type: "go", step }), [])

  return {
    step: parts === undefined ? state.step : missingPart ? 0 : Math.min(state.step, furthest),
    loading: parts === undefined,
    direction: state.direction,
    part,
    useStored,
    taskFile: state.taskFile,
    selected,
    mode: state.mode,
    ready,
    furthest,
    go,
    choosePart: (id: string, hasTask: boolean) => dispatch({ type: "part", id, hasTask }),
    setStored: (value: boolean) => dispatch({ type: "stored", value }),
    setFile: (file: File | null) => dispatch({ type: "file", file }),
    setMachines: (ids: readonly string[]) => dispatch({ type: "machines", ids }),
    setMode: (mode: RunMode) => dispatch({ type: "mode", mode }),
  }
}

export type Wizard = ReturnType<typeof useWizard>
