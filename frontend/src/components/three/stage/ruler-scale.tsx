"use client"

import { Html } from "@react-three/drei"
import { type ReactNode, type Ref, useEffect, useMemo } from "react"
import { BufferGeometry, Float32BufferAttribute, type Group, type LineBasicMaterial } from "three"
import { labelsOf, markLines, tickLines } from "./ruler-layout"

export const RULER_MAJOR = 0.1
const LABEL = 0.3

function linesOf(points: readonly number[]): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute([...points], 3))
  return geometry
}

function Label({
  at,
  signal,
  children,
}: {
  readonly at: [number, number, number]
  readonly signal?: boolean
  readonly children: ReactNode
}) {
  return (
    <Html position={at} center zIndexRange={[1, 0]} style={{ pointerEvents: "none" }}>
      <span
        className={
          signal === true
            ? "ruler-label text-xs font-medium whitespace-nowrap text-signal-ink tabular-nums"
            : "ruler-label text-xs whitespace-nowrap text-muted-foreground tabular-nums"
        }
      >
        {children}
      </span>
    </Html>
  )
}

export interface RulerScaleProps {
  readonly ref: Ref<Group>
  readonly length: number
  readonly scale: number
  readonly step: number
  readonly marks: readonly number[]
  readonly zero: boolean
  readonly unit?: string
  readonly format: (value: number) => string
  readonly rotation: number
  readonly steel: LineBasicMaterial
  readonly signal: LineBasicMaterial
}

export function RulerScale({
  ref,
  length,
  scale,
  step,
  marks,
  zero,
  unit,
  format,
  rotation,
  steel,
  signal,
}: RulerScaleProps) {
  const ticks = useMemo(
    () => linesOf(tickLines(length, step, scale, RULER_MAJOR)),
    [length, step, scale],
  )
  const marked = useMemo(
    () => linesOf(markLines(marks, length, scale, RULER_MAJOR * 1.6)),
    [marks, length, scale],
  )
  useEffect(() => () => ticks.dispose(), [ticks])
  useEffect(() => () => marked.dispose(), [marked])
  const half = (length * scale) / 2
  const x = (value: number) => value * scale - half
  return (
    <group ref={ref} rotation-y={rotation}>
      <lineSegments geometry={ticks} material={steel} />
      <lineSegments geometry={marked} material={signal} />
      {labelsOf(length, step, marks, zero).map((value) => (
        <Label key={value} at={[x(value), 0, LABEL]}>
          {format(value)}
        </Label>
      ))}
      {marks.map((value) => (
        <Label key={`mark-${value}`} at={[x(value), 0, LABEL + 0.04]} signal>
          {format(value)}
        </Label>
      ))}
      {unit !== undefined && <Label at={[half + 0.3, 0, LABEL]}>{unit}</Label>}
    </group>
  )
}
