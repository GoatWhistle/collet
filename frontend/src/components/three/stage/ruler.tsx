"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import {
  BufferGeometry,
  Float32BufferAttribute,
  type Group,
  LineBasicMaterial,
  Vector3,
} from "three"
import { scenePalette } from "../materials/palette"
import { type RulerMark, stepOf, uniqueValues } from "./ruler-layout"
import { RulerScale } from "./ruler-scale"

export interface RulerProps {
  readonly width: number
  readonly depth: number
  readonly scale: number
  readonly unit: string
  readonly marks: readonly RulerMark[]
  readonly format: (value: number) => string
}

const GAP = 0.16
const MARGIN = 0.4

function approach(current: number, goal: number, delta: number): number {
  return current + (goal - current) * (1 - Math.exp(-10 * Math.min(delta, 0.05)))
}

interface Sides {
  front: boolean | null
  left: boolean | null
}

function chooseSides(sides: Sides, local: Vector3): void {
  sides.front = sides.front === null ? local.z >= 0 : local.z > (sides.front ? -MARGIN : MARGIN)
  sides.left = sides.left === null ? local.x < 0 : local.x < (sides.left ? MARGIN : -MARGIN)
}

export function Ruler({ width, depth, scale, unit, marks, format }: RulerProps) {
  const camera = useThree((state) => state.camera)
  const root = useRef<Group>(null)
  const along = useRef<Group>(null)
  const across = useRef<Group>(null)
  const sides = useRef<Sides>({ front: null, left: null })
  const probe = useMemo(() => new Vector3(), [])
  const step = stepOf(Math.max(width, depth))
  const points = useMemo(
    () => marks.map((mark) => [(mark.x - width / 2) * scale, (depth / 2 - mark.y) * scale]),
    [marks, width, depth, scale],
  )
  const alongMarks = useMemo(() => uniqueValues(marks.map((mark) => mark.x)), [marks])
  const acrossMarks = useMemo(() => uniqueValues(marks.map((mark) => mark.y)), [marks])
  const guides = useMemo(() => {
    const geometry = new BufferGeometry()
    geometry.setAttribute(
      "position",
      new Float32BufferAttribute(new Float32Array(Math.max(points.length, 1) * 12), 3),
    )
    return geometry
  }, [points])
  const steel = useMemo(() => new LineBasicMaterial({ transparent: true, opacity: 0.9 }), [])
  const signal = useMemo(() => new LineBasicMaterial(), [])
  const guide = useMemo(() => new LineBasicMaterial({ transparent: true, opacity: 0.6 }), [])
  useEffect(() => () => guides.dispose(), [guides])
  useEffect(
    () => () => {
      steel.dispose()
      signal.dispose()
      guide.dispose()
    },
    [steel, signal, guide],
  )
  useFrame((_, delta) => {
    const node = root.current
    const row = along.current
    const column = across.current
    if (node === null || row === null || column === null) return
    const palette = scenePalette()
    steel.color.copy(palette.steel)
    signal.color.copy(palette.signal)
    guide.color.copy(palette.signal)
    const first = sides.current.front === null
    chooseSides(sides.current, node.worldToLocal(probe.copy(camera.position)))
    const z = (sides.current.front ? 1 : -1) * ((depth * scale) / 2 + GAP)
    const x = (sides.current.left ? -1 : 1) * ((width * scale) / 2 + GAP)
    row.position.z = first ? z : approach(row.position.z, z, delta)
    column.position.x = first ? x : approach(column.position.x, x, delta)
    row.scale.z = row.position.z >= 0 ? 1 : -1
    column.scale.z = column.position.x >= 0 ? 1 : -1
    const position = guides.getAttribute("position")
    points.forEach(([px = 0, pz = 0], index) => {
      position.setXYZ(index * 4, px, 0, pz)
      position.setXYZ(index * 4 + 1, px, 0, row.position.z)
      position.setXYZ(index * 4 + 2, px, 0, pz)
      position.setXYZ(index * 4 + 3, column.position.x, 0, pz)
    })
    position.needsUpdate = true
    guides.setDrawRange(0, points.length * 4)
  })
  return (
    <group ref={root}>
      <lineSegments geometry={guides} material={guide} />
      <RulerScale
        ref={along}
        length={width}
        scale={scale}
        step={step}
        marks={alongMarks}
        zero
        unit={unit}
        format={format}
        rotation={0}
        steel={steel}
        signal={signal}
      />
      <RulerScale
        ref={across}
        length={depth}
        scale={scale}
        step={step}
        marks={acrossMarks}
        zero={false}
        format={format}
        rotation={Math.PI / 2}
        steel={steel}
        signal={signal}
      />
    </group>
  )
}
