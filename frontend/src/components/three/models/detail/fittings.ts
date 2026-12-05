import type { Bag, Finish } from "../assembly"
import { box, rod, turn, type Vec3 } from "../shapes"
import {
  beads,
  capHeads,
  capSockets,
  corners,
  curve,
  type Facing,
  hexHeads,
  louvres,
} from "./pieces"

export function screws(
  points: readonly Vec3[],
  size: number,
  facing: Facing,
  finish: Finish = "ground",
): Bag {
  return { [finish]: capHeads(points, size, facing), rubber: capSockets(points, size, facing) }
}

export function bolts(
  points: readonly Vec3[],
  size: number,
  facing: Facing,
  finish: Finish = "ground",
): Bag {
  return { [finish]: hexHeads(points, size, facing) }
}

export function vent(width: number, height: number, count: number): Bag {
  return {
    rubber: [box([width + 0.02, height + 0.02, 0.006], [0, 0, 0], 0.003)],
    graphite: louvres(width, height, count),
  }
}

export function handle(length: number, finish: Finish = "chrome"): Bag {
  const reach = 0.045
  const end = length / 2 - 0.02
  return {
    [finish]: [
      rod(0.011, length, [0, 0, reach], [0, 0, 0], 20),
      ...[end, -end].flatMap((y) => [
        rod(0.009, reach, [0, y, reach / 2], [Math.PI / 2, 0, 0], 16),
        rod(0.018, 0.008, [0, y, 0.004], [Math.PI / 2, 0, 0], 16),
      ]),
    ],
  }
}

export function plate(width: number, height: number): Bag {
  const rivets = corners(width, height, Math.min(width, height) * 0.18, "xy")
  return {
    aluminum: [box([width, height, 0.005], [0, 0, 0], 0.002)],
    oxide: rivets.map((point) =>
      rod(0.006, 0.004, [point[0], point[1], 0.004], [Math.PI / 2, 0, 0], 10),
    ),
  }
}

const FOOT = [
  [0, 0],
  [0.075, 0],
  [0.075, 0.018],
  [0.05, 0.03],
  [0, 0.03],
] as const

export function feet(points: readonly Vec3[], scale = 1): Bag {
  const s = scale
  return {
    rubber: points.map(([x, y, z]) =>
      turn(
        FOOT.map(([r, h]) => [r * s, h * s] as const),
        [x, y, z],
        [0, 0, 0],
        14,
      ),
    ),
    oxide: points.flatMap(([x, y, z]) => [
      rod(0.038 * s, 0.026 * s, [x, y + 0.07 * s, z], [0, 0, 0], 6),
      rod(0.05 * s, 0.014 * s, [x, y + 0.037 * s, z], [0, 0, 0], 12),
    ]),
    ground: points.map(([x, y, z]) =>
      rod(0.018 * s, 0.09 * s, [x, y + 0.075 * s, z], [0, 0, 0], 6),
    ),
  }
}

export function hose(from: Vec3, bend: Vec3, to: Vec3, count: number, radius: number): Bag {
  const path = curve(from, bend, to, count)
  const end = path[path.length - 1] ?? to
  const before = path[path.length - 2] ?? from
  const tip: Vec3 = [end[0] * 2 - before[0], end[1] * 2 - before[1], end[2] * 2 - before[2]]
  return { graphite: beads(path, radius), brass: beads([end, tip], radius * 0.8) }
}
