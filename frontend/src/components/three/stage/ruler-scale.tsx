"use client"

import { useEffect, useMemo } from "react"
import { BufferGeometry, Float32BufferAttribute, type LineBasicMaterial } from "three"
import { RulerLabel } from "./ruler-label"
import { labelsOf, markLines, tickLines } from "./ruler-layout"

const MAJOR = 0.1
const LABEL = 0.28

function linesOf(points: readonly number[]): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute([...points], 3))
  return geometry
}

export interface RulerScaleProps {
  readonly name: string
  readonly length: number
  readonly scale: number
  readonly step: number
  readonly marks: readonly number[]
  readonly zero?: boolean
  readonly unit?: string
  readonly format: (value: number) => string
  readonly steel: LineBasicMaterial
  readonly signal: LineBasicMaterial
}

export function RulerScale({
  name,
  length,
  scale,
  step,
  marks,
  zero,
  unit,
  format,
  steel,
  signal,
}: RulerScaleProps) {
  const ticks = useMemo(() => linesOf(tickLines(length, step, scale, MAJOR)), [length, step, scale])
  const marked = useMemo(
    () => linesOf(markLines(marks, length, scale, MAJOR * 1.6)),
    [marks, length, scale],
  )
  useEffect(() => () => ticks.dispose(), [ticks])
  useEffect(() => () => marked.dispose(), [marked])
  const half = (length * scale) / 2
  const x = (value: number) => value * scale - half
  return (
    <>
      <lineSegments geometry={ticks} material={steel} />
      <lineSegments geometry={marked} material={signal} />
      {labelsOf(length, step, marks, zero === true).map((value) => (
        <RulerLabel key={value} at={[x(value), 0, LABEL]} priority={1} scale={name}>
          {format(value)}
        </RulerLabel>
      ))}
      {marks.map((value) => (
        <RulerLabel
          key={`mark-${value}`}
          at={[x(value), 0, LABEL]}
          priority={2}
          scale={name}
          signal
        >
          {format(value)}
        </RulerLabel>
      ))}
      {unit !== undefined && (
        <RulerLabel at={[half + 0.32, 0, LABEL]} priority={0} scale={name}>
          {unit}
        </RulerLabel>
      )}
    </>
  )
}
