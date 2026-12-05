"use client"

import type { MaterialKit } from "../../materials/kit"
import { Assembly, type Bag, bag, place } from "../assembly"
import { chain, curve, line, motor, rail, screws } from "../detail"
import { box, type Vec3 } from "../shapes"

export const UPRIGHT: Vec3 = [Math.PI / 2, Math.PI / 2, 0]

const CHAIN = [
  ...line([0, 1.32, 0], [0, 2.18, 0], 16),
  ...curve([0.02, 2.24, 0], [0.11, 2.4, 0], [0.2, 2.24, 0], 7),
  ...line([0.22, 2.18, 0], [0.22, 1.82, 0], 7),
]

const FACE_SCREWS = [-0.245, 0.245].flatMap((x) => line([x, 0.96, -0.208], [x, 2.36, -0.208], 6))

function columnParts(): Bag {
  return bag(
    {
      trim: [box([0.66, 1.58, 0.5], [0, 1.66, -0.46], 0.04)],
      ribbed: [box([0.3, 1.46, 0.02], [0, 1.66, -0.2], 0.004)],
      oxide: [box([0.09, 0.05, 0.12], [0.37, 1.3, -0.4], 0.01)],
    },
    ...[-0.2, 0.2].map((x) => place(rail(1.5, 0.05), [x, 1.66, -0.21], UPRIGHT)),
    screws(FACE_SCREWS, 0.008, "z"),
    place(chain(CHAIN, 0.07, 0.055), [0.37, 0, -0.42], [0, -Math.PI / 2, 0]),
    place(motor(0.11, 0.24), [0, 2.45, -0.46]),
  )
}

export function MillColumn({ kit }: { readonly kit: MaterialKit }) {
  return <Assembly id="mill-column" kit={kit} build={columnParts} />
}
