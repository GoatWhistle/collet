"use client"

import type { MaterialKit } from "../materials/kit"
import { Assembly, type Bag, bag } from "../models/assembly"
import { circle, screws } from "../models/detail"
import { Turned } from "../models/primitives"
import { box, rod, turn } from "../models/shapes"

const STUD = [
  [0, 0],
  [0.1, 0],
  [0.13, 0.03],
  [0.13, 0.06],
  [0.08, 0.085],
  [0.08, 0.11],
  [0.15, 0.12],
  [0.15, 0.14],
  [0, 0.14],
] as const

const TAPER = [
  [0, 0.13],
  [0.22, 0.13],
  [0.25, 0.16],
  [0.4, 0.97],
  [0, 0.97],
] as const

const FLANGE = [
  [0, 0.97],
  [0.58, 0.97],
  [0.62, 1.0],
  [0.62, 1.07],
  [0.52, 1.13],
  [0.62, 1.19],
  [0.62, 1.26],
  [0.58, 1.29],
  [0, 1.29],
] as const

const NOSE = [
  [0, 1.28],
  [0.32, 1.28],
  [0.42, 1.78],
  [0, 1.78],
] as const

const NUT = [
  [0, 1.79],
  [0.4, 1.79],
  [0.43, 1.82],
  [0.43, 2.14],
  [0.38, 2.17],
  [0.22, 2.17],
  [0, 2.17],
] as const

const PILOT = [
  [0, 1.7],
  [0.16, 1.7],
  [0.16, 2.0],
  [0.14, 2.02],
  [0, 2.02],
] as const

const LOCK = [
  [0, 2.0],
  [0.2, 2.0],
  [0.21, 2.02],
  [0.21, 2.08],
  [0.18, 2.1],
  [0, 2.1],
] as const

function baseParts(): Bag {
  return {
    ground: [turn(STUD, [0, 0, 0], [0, 0, 0], 32), turn(TAPER, [0, 0, 0], [0, 0, 0], 48)],
    oxide: [turn(FLANGE, [0, 0, 0], [0, 0, 0], 64)],
    rubber: [-1, 1].map((side) => box([0.12, 0.1, 0.16], [side * 0.58, 1.245, 0], 0.01)),
    graphite: [box([0.05, 0.05, 0.04], [0, 1.03, 0.6], 0.006)],
  }
}

function colletParts(): Bag {
  return bag(baseParts(), {
    ground: [turn(NOSE, [0, 0, 0], [0, 0, 0], 48)],
    graphite: [
      turn(
        [
          [0, 2.15],
          [0.22, 2.15],
          [0.19, 2.2],
          [0, 2.2],
        ],
        [0, 0, 0],
        [0, 0, 0],
        40,
      ),
    ],
    rubber: circle(4, 0.43, Math.PI / 4).map(([x, , z]) =>
      box([0.07, 0.16, 0.07], [x, 2.0, z], 0.008, [0, Math.atan2(x, z), 0]),
    ),
    coated: [rod(0.1, 0.32, [0, 2.34, 0], [0, 0, 0], 32)],
  })
}

function arborParts(): Bag {
  return bag(
    baseParts(),
    {
      ground: [rod(0.36, 0.42, [0, 1.49, 0], [0, 0, 0], 64), turn(PILOT, [0, 0, 0], [0, 0, 0], 40)],
      oxide: [turn(LOCK, [0, 0, 0], [0, 0, 0], 40)],
      rubber: [rod(0.07, 0.02, [0, 2.095, 0], [0, 0, 0], 6)],
      graphite: [-1, 1].map((side) => box([0.1, 0.12, 0.12], [side * 0.27, 1.76, 0], 0.012)),
    },
    screws(
      [
        [-0.27, 1.82, 0],
        [0.27, 1.82, 0],
      ],
      0.022,
      "y",
    ),
  )
}

export function ColletHolder({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position-y={-1.2}>
      <Assembly id="holder-collet" kit={kit} build={colletParts} />
      <Turned profile={NUT} material={kit.knurl} segments={64} round={0.012} />
    </group>
  )
}

export function Arbor({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position-y={-1.1}>
      <Assembly id="holder-arbor" kit={kit} build={arborParts} />
    </group>
  )
}
