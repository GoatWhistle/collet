"use client"

import { useEffect, useMemo } from "react"
import type { LineMaterial } from "three/addons/lines/LineMaterial.js"
import { LineSegments2 } from "three/addons/lines/LineSegments2.js"
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js"
import { axisLine, labelsOf, markLines, spacedValues, tickLines } from "./ruler-layout"
import { RulerText, TEXT_HEIGHT } from "./ruler-text"

const MAJOR = 0.1
const LABEL = 0.22

function linesOf(points: readonly number[], material: LineMaterial): LineSegments2 {
  const geometry = new LineSegmentsGeometry().setPositions([...points])
  return new LineSegments2(geometry, material)
}

export interface RulerScaleProps {
  readonly name: string
  readonly length: number
  readonly scale: number
  readonly step: number
  readonly marks: readonly number[]
  readonly zero: boolean
  readonly unit?: string
  readonly flat: boolean
  readonly format: (value: number) => string
  readonly steel: LineMaterial
  readonly signal: LineMaterial
}

export function RulerScale(props: RulerScaleProps) {
  const { name, length, scale, step, zero, unit, flat, format, steel, signal } = props
  const gap = (TEXT_HEIGHT * 1.8) / scale
  const marks = useMemo(() => spacedValues(props.marks, gap), [props.marks, gap])
  const lines = useMemo(
    () => linesOf(flat ? axisLine(length, scale) : tickLines(length, step, scale, MAJOR), steel),
    [flat, length, step, scale, steel],
  )
  const marked = useMemo(
    () => linesOf(markLines(marks, length, scale, MAJOR * 1.4), signal),
    [marks, length, scale, signal],
  )
  useEffect(() => () => lines.geometry.dispose(), [lines])
  useEffect(() => () => marked.geometry.dispose(), [marked])
  const half = (length * scale) / 2
  const at = (value: number): [number, number, number] => [value * scale - half, 0, LABEL]
  const text = { scale: name, flat }
  return (
    <>
      <primitive object={lines} />
      <primitive object={marked} />
      {labelsOf(length, step, marks, zero, gap).map((value) => (
        <RulerText
          key={`label-${value}`}
          {...text}
          text={format(value)}
          at={at(value)}
          signal={false}
        />
      ))}
      {marks.map((value) => (
        <RulerText key={`mark-${value}`} {...text} text={format(value)} at={at(value)} signal />
      ))}
      {unit !== undefined && (
        <RulerText {...text} text={unit} at={[half + 0.36, 0, LABEL]} signal={false} />
      )}
    </>
  )
}
