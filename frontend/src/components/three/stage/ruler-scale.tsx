"use client"

import { useEffect, useMemo } from "react"
import { BufferGeometry, Float32BufferAttribute, type LineBasicMaterial } from "three"
import { markLines, tickLines } from "./ruler-layout"

const MAJOR = 0.1

function linesOf(points: readonly number[]): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute([...points], 3))
  return geometry
}

export interface RulerScaleProps {
  readonly length: number
  readonly scale: number
  readonly step: number
  readonly marks: readonly number[]
  readonly steel: LineBasicMaterial
  readonly signal: LineBasicMaterial
}

export function RulerScale({ length, scale, step, marks, steel, signal }: RulerScaleProps) {
  const ticks = useMemo(() => linesOf(tickLines(length, step, scale, MAJOR)), [length, step, scale])
  const marked = useMemo(
    () => linesOf(markLines(marks, length, scale, MAJOR * 1.6)),
    [marks, length, scale],
  )
  useEffect(() => () => ticks.dispose(), [ticks])
  useEffect(() => () => marked.dispose(), [marked])
  return (
    <>
      <lineSegments geometry={ticks} material={steel} />
      <lineSegments geometry={marked} material={signal} />
    </>
  )
}
