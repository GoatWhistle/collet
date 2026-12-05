"use client"

import type { MaterialKit } from "../../materials/kit"
import { type Bag, bag, place } from "../assembly"
import { bolts, circle, hose, shifted } from "../detail"
import { Rod, Turned } from "../primitives"
import { box, rod, turn } from "../shapes"

const HOUSING = [
  [0, -0.18],
  [0.15, -0.18],
  [0.15, -0.205],
  [0.118, -0.215],
  [0.112, -0.25],
  [0.096, -0.262],
  [0, -0.262],
] as const

const NOSE = [
  [0, -0.26],
  [0.088, -0.26],
  [0.088, -0.335],
  [0.094, -0.34],
  [0.094, -0.356],
  [0.06, -0.362],
  [0, -0.362],
] as const

const HOLDER = [
  [0, -0.356],
  [0.06, -0.356],
  [0.065, -0.362],
  [0.065, -0.375],
  [0.05, -0.385],
  [0.065, -0.395],
  [0.065, -0.405],
  [0.05, -0.412],
  [0.044, -0.448],
  [0, -0.448],
] as const

const NUT = [
  [0, -0.446],
  [0.04, -0.446],
  [0.042, -0.452],
  [0.042, -0.48],
  [0.032, -0.494],
  [0, -0.494],
] as const

const COLLET = [
  [0, -0.49],
  [0.026, -0.49],
  [0.02, -0.502],
  [0, -0.502],
] as const

export function spindleParts(): Bag {
  const coolant = [-1, 1].map((side) =>
    place(
      bag(
        { oxide: [box([0.05, 0.035, 0.05], [0.15, -0.205, 0.08], 0.008)] },
        hose([0.15, -0.235, 0.08], [0.2, -0.36, 0.13], [0.07, -0.44, 0.06], 10, 0.012),
      ),
      [0, 0, 0],
      [0, 0, 0],
      [side, 1, 1],
    ),
  )
  return bag(
    {
      paint: [turn(HOUSING, [0, 0, 0], [0, 0, 0], 48)],
      ground: [
        turn(NOSE, [0, 0, 0], [0, 0, 0], 48),
        turn(COLLET, [0, 0, 0], [0, 0, 0], 32),
        ...[-0.072, 0.072].map((x) => box([0.026, 0.02, 0.03], [x, -0.366, 0], 0.004)),
      ],
      oxide: [turn(HOLDER, [0, 0, 0], [0, 0, 0], 48)],
      light: [rod(0.1, 0.006, [0, -0.27, 0], [0, 0, 0], 48)],
    },
    place(
      bolts(shifted(circle(8, 0.132, Math.PI / 8), [0, 0.205, 0]), 0.009, "y"),
      [0, 0, 0],
      [Math.PI, 0, 0],
    ),
    ...coolant,
  )
}

export function SpindleTool({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Turned profile={NUT} material={kit.knurl} segments={40} round={0.004} />
      <Rod radius={0.016} length={0.13} at={[0, -0.555, 0]} material={kit.tool} />
    </group>
  )
}
