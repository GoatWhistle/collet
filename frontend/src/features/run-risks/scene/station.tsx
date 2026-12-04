"use client"

import { type ThreeEvent, useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useState } from "react"
import { MachineModel, scenePalette, useKit } from "@/components/three"
import type { RiskMachine } from "../machines"
import { haloMaterial } from "./halo-material"

const EASE = 6
const HIGH_FROM = 0.6

export interface StationProps {
  readonly machine: RiskMachine
  readonly x: number
  readonly index: number
  readonly focused: boolean
  readonly dimmed: boolean
  readonly onSelect: (id: string) => void
}

export function Station({ machine, x, index, focused, dimmed, onSelect }: StationProps) {
  const [hovered, setHovered] = useState(false)
  const kit = useKit(dimmed ? 0.6 : 0, focused ? 0.45 : hovered ? 0.25 : 0)
  const probability = machine.risk?.probability ?? 0
  const material = useMemo(() => {
    const palette = scenePalette()
    const tone = machine.tone === "none" ? "grid" : machine.tone
    return haloMaterial({
      color: palette[tone],
      heat: Math.min(1, Math.sqrt(probability / HIGH_FROM)),
      live: machine.risk !== null,
      phase: index * 0.37,
    })
  }, [machine.tone, machine.risk, probability, index])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = "pointer"
    return () => {
      document.body.style.cursor = ""
    }
  }, [hovered])
  useFrame((_, delta) => {
    const step = 1 - Math.exp(-EASE * Math.min(delta, 0.05))
    const focus = material.uniforms.uFocus
    const dim = material.uniforms.uDim
    if (focus !== undefined) focus.value += ((focused || hovered ? 1 : 0) - focus.value) * step
    if (dim !== undefined) dim.value += ((dimmed ? 1 : 0) - dim.value) * step
  })
  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect(machine.id)
  }
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: three.js group, MachinePicker is the DOM equivalent
    <group
      position={[x, 0, 0]}
      onClick={select}
      onPointerOver={(event) => {
        event.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      <mesh rotation-x={-Math.PI / 2} position-y={0.012} material={material} renderOrder={1}>
        <planeGeometry args={[4.4, 4.4]} />
      </mesh>
      <MachineModel kind={machine.kind} kit={kit} phase={index * 1.3} />
    </group>
  )
}
