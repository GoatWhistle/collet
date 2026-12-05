"use client"

import type { RefObject } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../../materials/kit"
import { Assembly, type Bag, bag, place } from "../assembly"
import { carriage, corners, motor, plate, screws, seams, shifted, vent } from "../detail"
import { box, rod } from "../shapes"
import { UPRIGHT } from "./column"
import { MILL_HEAD_BASE } from "./constants"
import { SpindleTool, spindleParts } from "./spindle"

const SEAMS = [
  [
    [-0.221, -0.2, 0.2],
    [-0.221, 0.34, 0.2],
  ],
  [
    [0.221, -0.2, 0.2],
    [0.221, 0.34, 0.2],
  ],
  [
    [-0.2, 0.361, 0.2],
    [0.2, 0.361, 0.2],
  ],
] as const

function headParts(): Bag {
  return bag(
    {
      cast: [box([0.5, 0.2, 0.16], [0, 0.06, -0.16], 0.02)],
      paint: [box([0.44, 0.58, 0.46], [0, 0.07, 0.08], 0.05)],
      trim: [box([0.34, 0.26, 0.014], [0, 0.16, 0.312], 0.006)],
      rubber: [...seams(SEAMS), rod(0.016, 0.04, [-0.16, 0.44, 0.285], [Math.PI / 2, 0, 0], 16)],
      lamp: [box([0.22, 0.01, 0.005], [0, 0.07, 0.32], 0.001)],
      oxide: [box([0.1, 0.12, 0.1], [-0.16, 0.44, 0.22], 0.014)],
    },
    ...[-0.2, 0.2].flatMap((x) =>
      [-0.02, 0.14].map((y) => place(carriage(0.1, 0.05), [x, y, -0.18], UPRIGHT)),
    ),
    screws(shifted(corners(0.34, 0.26, 0.02, "xy"), [0, 0.16, 0.319]), 0.008, "z"),
    place(plate(0.14, 0.045), [-0.07, 0.24, 0.321]),
    place(vent(0.28, 0.1, 5), [0, -0.12, 0.312]),
    place(vent(0.26, 0.16, 6), [0.222, 0.1, 0.1], [0, Math.PI / 2, 0]),
    place(motor(0.13, 0.3), [0, 0.36, 0.06]),
    spindleParts(),
  )
}

export function MillHead({
  kit,
  head,
}: {
  readonly kit: MaterialKit
  readonly head: RefObject<Group | null>
}) {
  return (
    <group ref={head} position={[0, MILL_HEAD_BASE, 0]}>
      <Assembly id="mill-head" kit={kit} build={headParts} />
      <SpindleTool kit={kit} />
    </group>
  )
}
