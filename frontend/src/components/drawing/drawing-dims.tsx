import type { Bounds } from "@/components/three/part/rings"
import { Dimension, Extension } from "./dimension"
import type { Hole } from "./drawing-shape"
import { GAP, STEP, type View } from "./drawing-view"

export interface DrawingDimsProps {
  readonly view: View
  readonly bounds: Bounds
  readonly holes: readonly Hole[]
  readonly across: readonly number[]
  readonly along: readonly number[]
  readonly flipped: boolean
  readonly format: (value: number) => string
}

function near(a: number, b: number): boolean {
  return Math.abs(a - b) <= 0.05
}

export function OverallDims({ view, bounds, format }: DrawingDimsProps) {
  const [x0, y0, x1, y1] = bounds
  const below = view.bottom + GAP
  const aside = view.left - GAP
  return (
    <g className="text-muted-foreground" fill="currentColor" stroke="currentColor">
      <Extension x1={view.left} y1={view.bottom + 3} x2={view.left} y2={below + 5} />
      <Extension x1={view.right} y1={view.bottom + 3} x2={view.right} y2={below + 5} />
      <Dimension axis="x" from={view.left} to={view.right} at={below} text={format(x1 - x0)} />
      <Extension x1={view.left - 3} y1={view.top} x2={aside - 5} y2={view.top} />
      <Extension x1={view.left - 3} y1={view.bottom} x2={aside - 5} y2={view.bottom} />
      <Dimension axis="y" from={view.top} to={view.bottom} at={aside} text={format(y1 - y0)} />
    </g>
  )
}

export function HoleDims(props: DrawingDimsProps) {
  const { view, bounds, holes, across, along, flipped, format } = props
  const [x0, y0, x1] = bounds
  const marked = holes.filter((hole) => hole.marked)
  const offsetX = (hole: Hole) => (flipped ? x1 - hole.cx : hole.cx - x0)
  const highest = view.top - GAP - STEP * (across.length - 1)
  const farthest = view.right + GAP + STEP * (along.length - 1)
  return (
    <g className="text-signal-ink" fill="currentColor" stroke="currentColor">
      {across.length > 0 && (
        <Extension x1={view.left} y1={view.top - 3} x2={view.left} y2={highest - 5} />
      )}
      {across.map((value, index) => {
        const at = view.top - GAP - STEP * index
        const group = marked.filter((hole) => near(offsetX(hole), value))
        const top = Math.min(...group.map((hole) => view.y(hole.cy) - hole.r * view.scale))
        const x = view.left + value * view.scale
        return (
          <g key={`x-${value}`}>
            <Extension x1={x} y1={top - 6} x2={x} y2={at - 5} />
            <Dimension axis="x" from={view.left} to={x} at={at} text={format(value)} />
          </g>
        )
      })}
      {along.length > 0 && (
        <Extension x1={view.right + 3} y1={view.bottom} x2={farthest + 5} y2={view.bottom} />
      )}
      {along.map((value, index) => {
        const at = view.right + GAP + STEP * index
        const group = marked.filter((hole) => near(hole.cy - y0, value))
        const right = Math.max(...group.map((hole) => view.x(hole.cx) + hole.r * view.scale))
        const y = view.bottom - value * view.scale
        return (
          <g key={`y-${value}`}>
            <Extension x1={right + 6} y1={y} x2={at + 5} y2={y} />
            <Dimension axis="y" from={y} to={view.bottom} at={at} text={format(value)} />
          </g>
        )
      })}
    </g>
  )
}
