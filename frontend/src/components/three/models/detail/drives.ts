import type { Bag } from "../assembly"
import { box, rod, turn, type Vec3 } from "../shapes"
import { corners, hexHeads, line, oriented, shifted } from "./pieces"

export function rail(length: number, width: number): Bag {
  const holes = Math.max(2, Math.round(length / (width * 2.2)))
  const tall = width * 0.62
  return {
    ground: [
      box([length, tall * 0.55, width], [0, tall * 0.275, 0], width * 0.06),
      box([length, tall * 0.5, width * 0.78], [0, tall * 0.7, 0], width * 0.08),
    ],
    rubber: [
      ...line(
        [-length / 2 + width, tall * 0.95, 0],
        [length / 2 - width, tall * 0.95, 0],
        holes,
      ).map((point) => rod(width * 0.2, 0.004, point, [0, 0, 0], 6)),
      box([length, width * 0.06, width * 0.8], [0, tall * 0.55, 0], 0),
    ],
  }
}

export function carriage(length: number, width: number): Bag {
  const tall = width * 0.9
  const seal = (x: number) =>
    box([width * 0.16, tall * 0.9, width * 1.9], [x, tall * 0.48, 0], width * 0.05)
  return {
    oxide: [box([length, tall, width * 2], [0, tall / 2, 0], width * 0.12)],
    rubber: [seal(length / 2 + width * 0.06), seal(-length / 2 - width * 0.06)],
    brass: [
      rod(
        width * 0.1,
        width * 0.3,
        [length / 2 + width * 0.25, tall * 0.55, 0],
        [0, 0, Math.PI / 2],
        6,
      ),
    ],
  }
}

export function chain(points: readonly Vec3[], width: number, pitch: number): Bag {
  const plate = box([pitch * 0.62, pitch * 1.12, width * 0.14], [0, 0, 0], 0).geometry
  const bar = box([pitch * 0.5, pitch * 0.22, width], [0, 0, 0], 0).geometry
  return {
    rubber: [-1, 1].flatMap((side) =>
      oriented(shifted(points, [0, 0, side * width * 0.42]), plate),
    ),
    graphite: oriented(points, bar),
  }
}

export function motor(r: number, l: number): Bag {
  const flange = r * 0.22
  const fins = line([0, flange + l * 0.24, 0], [0, l * 0.78, 0], 4)
  return {
    oxide: [
      box([r * 2.2, flange, r * 2.2], [0, flange / 2, 0], r * 0.16),
      turn(
        [
          [0, l],
          [r * 0.72, l],
          [r * 0.66, l + r * 0.16],
          [0, l + r * 0.2],
        ],
        [0, 0, 0],
        [0, 0, 0],
        32,
      ),
    ],
    ground: hexHeads(
      shifted(corners(r * 2.2, r * 2.2, r * 0.22, "xz"), [0, flange, 0]),
      r * 0.1,
      "y",
    ),
    graphite: [
      turn(
        [
          [0, flange],
          [r * 0.9, flange],
          [r, flange + r * 0.12],
          [r, l - r * 0.1],
          [r * 0.82, l],
          [0, l],
        ],
        [0, 0, 0],
        [0, 0, 0],
        40,
      ),
      ...fins.map((point) => rod(r * 1.07, l * 0.04, point, [0, 0, 0], 16)),
      box([r * 0.7, r * 0.62, r * 0.75], [r * 1.12, l * 0.62, 0], r * 0.1),
    ],
    rubber: [
      rod(r * 0.16, r * 0.3, [r * 1.5, l * 0.68, r * 0.14], [0, 0, Math.PI / 2], 16),
      rod(r * 0.12, r * 0.26, [r * 1.48, l * 0.55, -r * 0.16], [0, 0, Math.PI / 2], 16),
    ],
  }
}
