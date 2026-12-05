"use client"

import type { MaterialKit } from "../../materials/kit"
import { Assembly, type Bag, bag } from "../assembly"
import { bolts, screws } from "../detail"
import { box, rod } from "../shapes"
import { MILL_TABLE_TOP, VISE_OPENING } from "./constants"

const JAW = 0.05
const DEPTH = 0.3
const REACH = VISE_OPENING / 2 + JAW / 2
const FACE = REACH - JAW / 2 - 0.011
const SIDEWAYS = [0, 0, Math.PI / 2] as const

function viseParts(): Bag {
  const teeth = [-1, 1].flatMap((side) =>
    Array.from({ length: 9 }, (_, index) =>
      box([0.004, 0.004, DEPTH - 0.03], [side * FACE, 0.068 + index * 0.0075, 0], 0),
    ),
  )
  return bag(
    {
      cast: [
        box([0.78, 0.05, DEPTH], [0.06, 0.025, 0], 0.014),
        box([0.08, 0.03, 0.1], [-0.36, 0.015, 0.19], 0.01),
        box([0.08, 0.03, 0.1], [0.48, 0.015, -0.19], 0.01),
        box([JAW, 0.13, DEPTH], [-REACH, 0.085, 0], 0.012),
        box([JAW * 1.5, 0.12, DEPTH], [REACH + 0.012, 0.08, 0], 0.012),
        box([0.07, 0.09, 0.12], [0.42, 0.07, 0], 0.012),
      ],
      ground: [
        ...[-0.1, 0.1].map((z) => box([VISE_OPENING, 0.022, 0.014], [0, 0.039, z], 0.003)),
        ...[-1, 1].map((side) =>
          box([0.014, 0.075, DEPTH - 0.02], [side * (REACH - JAW / 2 - 0.004), 0.1, 0], 0.002),
        ),
        ...teeth,
        rod(0.014, 0.2, [0.36, 0.07, 0], SIDEWAYS, 20),
      ],
      oxide: [
        rod(0.02, 0.05, [0.475, 0.07, 0], SIDEWAYS, 6),
        rod(0.008, 0.16, [0.505, 0.07, 0.07], [Math.PI / 2, 0, 0], 12),
      ],
      rubber: [rod(0.014, 0.05, [0.505, 0.07, 0.16], [Math.PI / 2, 0, 0], 16)],
    },
    bolts(
      [
        [-0.36, 0.03, 0.2],
        [0.48, 0.03, -0.2],
      ],
      0.018,
      "y",
      "oxide",
    ),
    screws(
      [-0.12, 0.12].map((z) => [FACE, 0.1, z] as const),
      0.008,
      "-x",
    ),
    screws(
      [-0.12, 0.12].map((z) => [-FACE, 0.1, z] as const),
      0.008,
      "x",
    ),
  )
}

export function MillVise({ kit }: { readonly kit: MaterialKit }) {
  return <Assembly id="mill-vise" kit={kit} build={viseParts} at={[0, MILL_TABLE_TOP, 0]} />
}
