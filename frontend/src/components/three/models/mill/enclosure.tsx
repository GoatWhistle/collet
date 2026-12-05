"use client"

import type { MaterialKit } from "../../materials/kit"
import { Assembly, type Bag, bag, place } from "../assembly"
import { frame, handle, line, plate, screws, seams, vent } from "../detail"
import { box, moved, rod } from "../shapes"

const DOOR_HEIGHT = 1.44
const BAR = 0.05

function door(width: number): Bag {
  return bag(
    {
      glass: [box([width - BAR, DOOR_HEIGHT - BAR, 0.014], [0, 0, 0], 0)],
      paint: frame(width, DOOR_HEIGHT, BAR, 0.035),
      rubber: frame(width - BAR * 2 + 0.024, DOOR_HEIGHT - BAR * 2 + 0.024, 0.014, 0.024),
      oxide: [-0.3, 0.3].map((u) =>
        rod(0.022, 0.018, [u * width, DOOR_HEIGHT / 2 + 0.03, -0.01], [Math.PI / 2, 0, 0], 20),
      ),
    },
    place(handle(0.42), [-(width - BAR) / 2, 0, 0.018]),
  )
}

function side(x: number): Bag {
  return place(
    {
      paint: [
        box([0.03, 0.3, 1.4], [0, 1.02, 0], 0.01),
        box([0.03, 0.2, 1.4], [0, 2.34, 0], 0.01),
        box([0.04, 1.1, 0.05], [0, 1.7, 0.02], 0.012),
      ],
      glass: [box([0.014, 1.08, 1.36], [0, 1.7, 0], 0)],
      rubber: moved(frame(1.38, 1.1, 0.016, 0.026), [0, 1.7, 0], [0, Math.PI / 2, 0]),
    },
    [x, 0, 0],
  )
}

const POSTS = [-1.085, 1.085].flatMap((x) => [-0.725, 0.725].map((z) => [x, z] as const))

const ROOF_SEAMS = [
  [
    [-0.38, 2.521, -0.7],
    [-0.38, 2.521, 0.7],
  ],
  [
    [0.38, 2.521, -0.7],
    [0.38, 2.521, 0.7],
  ],
] as const

function enclosureParts(): Bag {
  return bag(
    {
      paint: [
        box([2.2, 1.62, 0.05], [0, 1.66, -0.74], 0.014),
        box([2.26, 0.08, 1.56], [0, 2.48, 0], 0.03),
        ...POSTS.map(([x, z]) => box([0.075, 1.62, 0.075], [x, 1.66, z], 0.02)),
      ],
      rubber: seams(ROOF_SEAMS),
      trim: [
        box([1.5, 0.03, 0.9], [0, 2.53, -0.1], 0.012),
        box([2.24, 0.16, 0.06], [0, 2.37, 0.745], 0.018),
        box([2.24, 0.1, 0.1], [0, 0.9, 0.735], 0.018),
      ],
      lamp: [box([0.7, 0.014, 0.006], [-0.6, 2.37, 0.777], 0.001)],
      ground: [
        box([2.1, 0.012, 0.03], [0, 0.956, 0.76], 0.003),
        box([2.1, 0.012, 0.03], [0, 2.29, 0.79], 0.003),
      ],
      light: [box([1.3, 0.016, 0.06], [0, 2.425, 0.3], 0.004)],
    },
    place(vent(0.5, 0.3, 7), [0.45, 2.547, -0.15], [-Math.PI / 2, 0, 0]),
    side(-1.095),
    side(1.095),
    screws(line([1.112, 2.34, -0.62], [1.112, 2.34, 0.62], 7), 0.008, "x"),
    place(plate(0.26, 0.06), [0.82, 2.37, 0.777]),
    place(door(0.98), [0.56, 1.66, 0.762]),
    place(door(0.98), [0.42, 1.66, 0.8]),
  )
}

export function MillEnclosure({ kit }: { readonly kit: MaterialKit }) {
  return <Assembly id="mill-enclosure" kit={kit} build={enclosureParts} />
}
