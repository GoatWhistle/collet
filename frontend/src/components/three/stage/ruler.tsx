"use client"

import { Html } from "@react-three/drei"
import { useEffect, useMemo } from "react"
import { BufferGeometry, Float32BufferAttribute, LineBasicMaterial } from "three"
import { scenePalette } from "../materials/palette"

export interface RulerProps {
  readonly width: number
  readonly depth: number
  readonly scale: number
  readonly unit: string
  readonly y?: number
}

const STEPS = [5, 10, 20, 25, 50, 100, 200, 500, 1000]
const GAP = 0.22
const MAJOR = 0.1
const MINOR = 0.05

function stepOf(span: number): number {
  return STEPS.find((step) => span / step <= 6) ?? 1000
}

function values(length: number, step: number): number[] {
  const list: number[] = []
  for (let value = 0; value <= length + 1e-6; value += step / 2) list.push(value)
  return list
}

interface Axis {
  readonly at: (value: number) => [number, number, number]
  readonly tick: (value: number, size: number) => [number, number, number]
  readonly label: (value: number) => [number, number, number]
}

function axes(width: number, depth: number, scale: number, y: number): [Axis, Axis] {
  const left = (-width * scale) / 2
  const front = (depth * scale) / 2
  const along: Axis = {
    at: (value) => [left + value * scale, y, front + GAP],
    tick: (value, size) => [left + value * scale, y, front + GAP + size],
    label: (value) => [left + value * scale, y, front + GAP + MAJOR + 0.12],
  }
  const across: Axis = {
    at: (value) => [left - GAP, y, front - value * scale],
    tick: (value, size) => [left - GAP - size, y, front - value * scale],
    label: (value) => [left - GAP - MAJOR - 0.16, y, front - value * scale],
  }
  return [along, across]
}

export function Ruler({ width, depth, scale, unit, y = 0.004 }: RulerProps) {
  const step = stepOf(Math.max(width, depth))
  const [along, across] = useMemo(() => axes(width, depth, scale, y), [width, depth, scale, y])
  const geometry = useMemo(() => {
    const points: number[] = []
    for (const [axis, length] of [
      [along, width],
      [across, depth],
    ] as const) {
      points.push(...axis.at(0), ...axis.at(length))
      for (const value of values(length, step)) {
        const size = value % step === 0 ? MAJOR : MINOR
        points.push(...axis.at(value), ...axis.tick(value, size))
      }
    }
    const built = new BufferGeometry()
    built.setAttribute("position", new Float32BufferAttribute(points, 3))
    return built
  }, [along, across, width, depth, step])
  const material = useMemo(
    () => new LineBasicMaterial({ color: scenePalette().steel, transparent: true, opacity: 0.9 }),
    [],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  const labels = [
    ...values(width, step * 2).map((value) => ({
      key: `x${value}`,
      value,
      at: along.label(value),
    })),
    ...values(depth, step * 2)
      .filter((value) => value > 0)
      .map((value) => ({ key: `z${value}`, value, at: across.label(value) })),
  ]
  return (
    <group>
      <lineSegments geometry={geometry} material={material} renderOrder={-1} />
      {labels.map(({ key, value, at }) => (
        <Html key={key} position={at} center zIndexRange={[1, 0]} style={{ pointerEvents: "none" }}>
          <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {value}
          </span>
        </Html>
      ))}
      <Html
        position={along.label(width + step * 0.6)}
        center
        zIndexRange={[1, 0]}
        style={{ pointerEvents: "none" }}
      >
        <span className="text-xs text-muted-foreground">{unit}</span>
      </Html>
    </group>
  )
}
