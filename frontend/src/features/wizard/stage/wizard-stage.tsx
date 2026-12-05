"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Floor, type MachineKind, type PartGeometry, SceneCanvas } from "@/components/three"
import { ROUTE_ORDER } from "../coverage"
import { StageCamera } from "./stage-camera"
import { arcSlots } from "./stage-layout"
import { StageMachine, type Travel } from "./stage-machine"
import type { Station } from "./stage-motion"
import { StagePart } from "./stage-part"
import { WizardFlat } from "./wizard-flat"

export interface StageMachineInput {
  readonly id: string
  readonly kind: MachineKind
  readonly selected: boolean
}

export interface WizardStageProps {
  readonly step: number
  readonly partKey: string | null
  readonly geometry: PartGeometry | null
  readonly machines: readonly StageMachineInput[]
  readonly focus: string | null
  readonly building: boolean
}

function useCalm(): boolean {
  const [calm, setCalm] = useState(false)
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    setCalm(query.matches)
    const listen = () => setCalm(query.matches)
    query.addEventListener("change", listen)
    return () => query.removeEventListener("change", listen)
  }, [])
  return calm
}

export function WizardStage({
  step,
  partKey,
  geometry,
  machines,
  focus,
  building,
}: WizardStageProps) {
  const calm = useCalm()
  const travel = useRef<Travel>({ active: null })
  const slots = useMemo(() => arcSlots(machines.length), [machines.length])
  const wide = step >= 2
  const stations = useMemo<Station[]>(() => {
    const placed = machines.flatMap((machine, index) => {
      const slot = slots[index]
      return slot === undefined || !machine.selected || machine.kind === "transport"
        ? []
        : [{ id: machine.id, slot, rank: ROUTE_ORDER.indexOf(machine.kind) }]
    })
    return placed.sort((a, b) => a.rank - b.rank).map(({ id, slot }) => ({ id, slot }))
  }, [machines, slots])

  return (
    <SceneCanvas
      camera={{ position: [0, 5, 16], fov: 35 }}
      fallback={<WizardFlat step={step} geometry={geometry} machines={machines} focus={focus} />}
      post
    >
      <StageCamera step={step} count={machines.length} building={building} />
      {machines.map((machine, index) => {
        const slot = slots[index]
        if (slot === undefined) return null
        return (
          <StageMachine
            key={machine.id}
            id={machine.id}
            kind={machine.kind}
            slot={slot}
            order={index}
            selected={machine.selected}
            focused={focus === machine.id}
            visible={wide}
            travel={travel}
          />
        )
      })}
      {geometry !== null && (
        <StagePart
          key={partKey}
          geometry={geometry}
          wide={wide}
          building={building}
          stations={stations}
          travel={travel}
          calm={calm}
        />
      )}
      <Floor size={48} cell={0.5} />
    </SceneCanvas>
  )
}
