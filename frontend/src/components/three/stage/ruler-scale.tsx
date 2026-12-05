"use client"

import { useEffect, useMemo } from "react"
import { BufferGeometry, Float32BufferAttribute, type LineBasicMaterial } from "three"
import { axisLine, labelsOf, markLines, spacedValues, tickLines } from "./ruler-layout"
import { RulerText, TEXT_HEIGHT } from "./ruler-text"

const MAJOR = 0.1
const LABEL = 0.22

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
  readonly zero: boolean
  readonly unit?: string
  readonly flat: boolean
  readonly format: (value: number) => string
  readonly steel: LineBasicMaterial
  readonly signal: LineBasicMaterial
}

export function RulerScale(props: RulerScaleProps) {
  const { name, length, scale, step, zero, unit, flat, format, steel, signal } = props
  const gap = (TEXT_HEIGHT * 1.8) / scale
  const marks = useMemo(() => spacedValues(props.marks, gap), [props.marks, gap])
  const lines = useMemo(
    () => linesOf(flat ? axisLine(length, scale) : tickLines(length, step, scale, MAJOR)),
    [flat, length, step, scale],
  )
  const marked = useMemo(
    () => linesOf(markLines(marks, length, scale, MAJOR * 1.4)),
    [marks, length, scale],
  )
  useEffect(() => () => lines.dispose(), [lines])
  useEffect(() => () => marked.dispose(), [marked])
  const half = (length * scale) / 2
  const at = (value: number): [number, number, number] => [value * scale - half, 0, LABEL]
  const text = { scale: name, flat }
  return (
    <>
      <lineSegments geometry={lines} material={steel} />
      <lineSegments geometry={marked} material={signal} />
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
