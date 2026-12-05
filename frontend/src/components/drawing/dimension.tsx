import { FONT } from "./drawing-view"

const ARROW = 9
const WING = 2.4
const CHAR = FONT * 0.62

export interface DimensionProps {
  readonly axis: "x" | "y"
  readonly from: number
  readonly to: number
  readonly at: number
  readonly text: string
}

function arrow(axis: "x" | "y", tip: number, at: number, toward: 1 | -1): string {
  const base = tip + ARROW * toward
  if (axis === "x") return `M${tip} ${at}L${base} ${at - WING}L${base} ${at + WING}Z`
  return `M${at} ${tip}L${at - WING} ${base}L${at + WING} ${base}Z`
}

function label(axis: "x" | "y", from: number, to: number, at: number, text: string) {
  const width = text.length * CHAR
  const length = to - from
  const fits = length >= width + ARROW * 2 + 6
  if (axis === "x") {
    const x = fits ? (from + to) / 2 : to + ARROW + 4
    return (
      <text x={x} y={at - 6} textAnchor={fits ? "middle" : "start"} stroke="none">
        {text}
      </text>
    )
  }
  const y = fits ? (from + to) / 2 : from - ARROW - 4
  return (
    <text
      transform={`translate(${at - 6} ${y}) rotate(-90)`}
      textAnchor={fits ? "middle" : "start"}
      stroke="none"
    >
      {text}
    </text>
  )
}

export function Dimension({ axis, from, to, at, text }: DimensionProps) {
  const low = Math.min(from, to)
  const high = Math.max(from, to)
  const inside = high - low >= ARROW * 2 + 4
  const reach = inside ? 0 : ARROW + 6
  const line =
    axis === "x" ? `M${low - reach} ${at}H${high + reach}` : `M${at} ${low - reach}V${high + reach}`
  return (
    <g>
      <path d={line} fill="none" strokeWidth={0.75} />
      <path
        d={`${arrow(axis, low, at, inside ? 1 : -1)}${arrow(axis, high, at, inside ? -1 : 1)}`}
        stroke="none"
      />
      {label(axis, low, high, at, text)}
    </g>
  )
}

export interface ExtensionProps {
  readonly x1: number
  readonly y1: number
  readonly x2: number
  readonly y2: number
}

export function Extension({ x1, y1, x2, y2 }: ExtensionProps) {
  return <path d={`M${x1} ${y1}L${x2} ${y2}`} fill="none" strokeWidth={0.75} />
}
