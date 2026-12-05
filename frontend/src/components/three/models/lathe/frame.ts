import { type Bag, bag, place } from "../assembly"
import {
  bolts,
  circle,
  corners,
  feet,
  handle,
  line,
  motor,
  plate,
  screws,
  shifted,
  vent,
} from "../detail"
import { box, rod, type Vec3 } from "../shapes"
import { ALONG } from "./spindle"

const SLANT: Vec3 = [0.35, 0, 0]
const PANELS = [-0.6, 0.6]

function covers(): Bag {
  const steps = [0, 1, 2].map((step) =>
    box(
      [0.36 - step * 0.02, 0.03, 0.22 - step * 0.02],
      [0.3 + step * 0.34, 1.17, -0.1],
      0.006,
      SLANT,
    ),
  )
  return { ground: steps }
}

export function frameParts(): Bag {
  return bag(
    feet(shifted(corners(2.5, 1.3, 0.12, "xz"), [0, 0, 0])),
    {
      oxide: [
        box([2.5, 0.1, 1.3], [0, 0.07, 0], 0.01),
        rod(0.16, 0.06, [-0.615, 1.45, 0], ALONG, 56),
      ],
      trim: [box([2.55, 0.9, 1.35], [0, 0.57, 0], 0.03)],
      paint: [
        ...PANELS.map((x) => box([1.0, 0.36, 0.012], [x, 0.55, 0.678], 0.005)),
        box([0.64, 0.92, 0.9], [-0.95, 1.46, -0.1], 0.04),
      ],
      cast: [box([2.2, 0.14, 0.62], [0.1, 1.08, -0.1], 0.016, SLANT)],
      ground: [-0.16, 0.16].map((z) =>
        box([1.9, 0.02, 0.05], [0.2, 1.16 - z * 0.37, -0.1 + z], 0.005, SLANT),
      ),
      rubber: [box([0.006, 0.84, 0.006], [0, 0.57, 0.676], 0)],
    },
    covers(),
    ...PANELS.map((x) =>
      place(handle(0.2), [x + (x < 0 ? 0.36 : -0.36), 0.55, 0.684], [0, 0, Math.PI / 2]),
    ),
    screws(
      PANELS.flatMap((x) => shifted(corners(1.0, 0.36, 0.03, "xy"), [x, 0.55, 0.684])),
      0.008,
      "z",
    ),
    place(vent(0.56, 0.36, 8), [-1.277, 0.6, 0], [0, -Math.PI / 2, 0]),
    place(vent(0.4, 0.24, 6), [-0.95, 1.6, 0.352]),
    place(plate(0.24, 0.07), [-0.95, 1.25, 0.353]),
    bolts(shifted(circle(8, 0.13, Math.PI / 8, "yz"), [-0.585, 1.45, 0]), 0.012, "x"),
  )
}

export function conveyorParts(): Bag {
  return place(
    bag(
      {
        trim: [box([0.9, 0.16, 0.36], [0, 0, 0], 0.03)],
        bellows: [box([0.86, 0.012, 0.3], [0, 0.086, 0], 0.002)],
      },
      bolts(line([-0.38, 0.04, 0.181], [0.38, 0.04, 0.181], 6), 0.01, "z"),
      place(motor(0.06, 0.12), [0.48, 0, 0.1], [0, 0, -Math.PI / 2]),
    ),
    [1.56, 0.4, 0.2],
    [0, 0, 0.5],
  )
}
