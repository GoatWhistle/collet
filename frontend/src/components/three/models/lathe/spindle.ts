import { type Bag, bag, place } from "../assembly"
import { bolts, circle, screws, shifted } from "../detail"
import { box, rod, turn, type Vec3 } from "../shapes"

export const ALONG: Vec3 = [0, 0, -Math.PI / 2]

const BODY = [
  [0, -0.07],
  [0.21, -0.07],
  [0.212, 0.04],
  [0.19, 0.07],
  [0, 0.07],
] as const

const LIVE_CENTER = [
  [0, -0.06],
  [0.05, -0.06],
  [0.05, 0.02],
  [0.034, 0.03],
  [0.03, 0.05],
  [0.004, 0.1],
  [0, 0.1],
] as const

export function chuckParts(): Bag {
  const jaws = [0, 1, 2].map((jaw) =>
    place(
      bag(
        {
          oxide: [box([0.1, 0.11, 0.06], [0.1, 0.125, 0], 0.008)],
          ground: [box([0.06, 0.05, 0.05], [0.14, 0.085, 0], 0.005)],
        },
        screws(
          [
            [0.08, 0.18, 0],
            [0.12, 0.18, 0],
          ],
          0.008,
          "y",
        ),
      ),
      [0, 0, 0],
      [(jaw * Math.PI * 2) / 3, 0, 0],
    ),
  )
  return bag(
    {
      ground: [
        turn(BODY, [0, 0, 0], ALONG, 56),
        rod(0.07, 0.6, [0.42, 0, 0], ALONG, 40),
        rod(0.052, 0.2, [0.82, 0, 0], ALONG, 32),
      ],
      oxide: [rod(0.215, 0.02, [-0.06, 0, 0], ALONG, 56), rod(0.09, 0.15, [0, 0, 0], ALONG, 32)],
      rubber: circle(3, 0.17, Math.PI / 3, "yz").map((point) =>
        rod(0.012, 0.01, [0.072, point[1], point[2]], ALONG, 12),
      ),
    },
    bolts(shifted(circle(3, 0.1, Math.PI / 3, "yz"), [0.07, 0, 0]), 0.012, "x"),
    ...jaws,
  )
}

export function tailParts(): Bag {
  return bag(
    {
      paint: [box([0.3, 0.42, 0.44], [1.0, 1.36, -0.1], 0.04)],
      cast: [box([0.36, 0.06, 0.5], [1.0, 1.13, -0.1], 0.02)],
      ground: [
        rod(0.05, 0.22, [0.76, 1.45, 0], ALONG, 32),
        turn(LIVE_CENTER, [0.62, 1.45, 0], [0, 0, Math.PI / 2], 32),
      ],
      oxide: [rod(0.03, 0.12, [1.18, 1.45, 0], ALONG, 24)],
    },
    bolts(
      [
        [0.88, 1.16, 0.1],
        [1.12, 1.16, 0.1],
      ],
      0.014,
      "y",
      "oxide",
    ),
  )
}

export function turretParts(): Bag {
  const stations = [0, 1, 2, 3, 4, 5, 6, 7].map((station) =>
    place(
      bag(
        {
          oxide: [box([0.045, 0.05, 0.1], [0, 0.15, -0.085], 0.006)],
          coated: [box([0.02, 0.02, 0.05], [0, 0.15, -0.155], 0.002)],
        },
        screws([[0, 0.176, -0.085]], 0.007, "y"),
      ),
      [0, 0, 0],
      [0, 0, (station * Math.PI) / 4],
    ),
  )
  return bag(
    {
      cast: [box([0.34, 0.14, 0.34], [0, -0.13, 0.04], 0.03)],
      bellows: [box([0.5, 0.03, 0.3], [0.32, -0.19, 0.04], 0.004)],
      ground: [rod(0.17, 0.12, [0, 0, 0], [Math.PI / 2, 0, 0], 8)],
      trim: [rod(0.15, 0.12, [0, 0, 0.1], [Math.PI / 2, 0, 0], 40)],
      oxide: [rod(0.07, 0.14, [0, 0, -0.01], [Math.PI / 2, 0, 0], 32)],
    },
    bolts(shifted(circle(6, 0.045, 0, "xy"), [0, 0, -0.08]), 0.008, "-z"),
    ...stations,
  )
}
