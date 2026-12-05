"use client"

import type { MaterialKit } from "../../materials/kit"
import { Assembly, type Bag, bag, place } from "../assembly"
import { corners, feet, handle, plate, rail, screws, seams, shifted, vent } from "../detail"
import { box, rod, type Vec3 } from "../shapes"

const FEET: readonly Vec3[] = [
  [-0.98, 0, -0.62],
  [0.98, 0, -0.62],
  [-0.98, 0, 0.62],
  [0.98, 0, 0.62],
]

const DOORS = [-0.55, 0.55]

const SEAMS = [
  [
    [0, 0.18, 0.751],
    [0, 0.82, 0.751],
  ],
  [
    [-1.03, 0.18, 0.751],
    [-1.03, 0.82, 0.751],
  ],
  [
    [1.03, 0.18, 0.751],
    [1.03, 0.82, 0.751],
  ],
  [
    [-1.101, 0.2, 0.2],
    [-1.101, 0.8, 0.2],
  ],
  [
    [1.101, 0.2, 0.2],
    [1.101, 0.8, 0.2],
  ],
] as const

const SIDEWAYS: Vec3 = [0, 0, Math.PI / 2]

function chipBin(): Bag {
  const wheels = [-0.24, 0.24].flatMap((x) =>
    [-0.08, 0.08].map((z) => rod(0.035, 0.03, [x, -0.15, z], SIDEWAYS, 20)),
  )
  return place(
    bag(
      {
        trim: [box([0.62, 0.3, 0.26], [0, 0, 0], 0.03)],
        oxide: [box([0.56, 0.02, 0.2], [0, 0.151, 0], 0.004), rod(0.03, 0.1, [0.2, 0.2, -0.02])],
        rubber: [...wheels, rod(0.012, 0.5, [0.2, 0.42, -0.07], [0.25, 0, 0], 12)],
      },
      place(handle(0.26), [0, 0.03, 0.13], SIDEWAYS),
    ),
    [-0.72, 0.22, 0.86],
  )
}

function baseParts(): Bag {
  return bag(
    feet(FEET),
    {
      oxide: [
        box([2.12, 0.1, 1.42], [0, 0.14, 0], 0.01),
        box([0.09, 0.06, 0.05], [0, 0.94, -0.56], 0.01),
        box([0.09, 0.06, 0.05], [0, 0.94, 0.64], 0.01),
      ],
      trim: [box([2.2, 0.66, 1.5], [0, 0.5, 0], 0.03)],
      paint: [
        box([2.22, 0.05, 1.52], [0, 0.845, 0], 0.016),
        ...DOORS.map((x) => box([0.9, 0.3, 0.012], [x, 0.5, 0.752], 0.005)),
      ],
      cast: [box([1.96, 0.05, 1.3], [0, 0.895, 0.04], 0.012)],
      rubber: seams(SEAMS),
      ground: [rod(0.016, 1.2, [0, 0.935, 0.04], [Math.PI / 2, 0, 0], 20)],
      lamp: [box([0.3, 0.012, 0.005], [0.72, 0.665, 0.753], 0.001)],
    },
    ...[-0.36, 0.36].map((x) => place(rail(1.22, 0.06), [x, 0.905, 0.04], [0, Math.PI / 2, 0])),
    ...DOORS.map((x) => place(handle(0.2), [x * 0.36, 0.5, 0.758])),
    screws(
      DOORS.flatMap((x) => shifted(corners(0.9, 0.3, 0.035, "xy"), [x, 0.5, 0.758])),
      0.009,
      "z",
    ),
    place(vent(0.56, 0.32, 8), [1.102, 0.52, -0.2], [0, Math.PI / 2, 0]),
    place(vent(0.56, 0.32, 8), [-1.102, 0.52, -0.2], [0, -Math.PI / 2, 0]),
    chipBin(),
    place(plate(0.3, 0.07), [0.72, 0.72, 0.753]),
  )
}

export function MillBase({ kit }: { readonly kit: MaterialKit }) {
  return <Assembly id="mill-base" kit={kit} build={baseParts} />
}
