"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { Assembly, type Bag, bag } from "../models/assembly"
import { bolts, corners, line, screws } from "../models/detail"
import { box, rod, turn, type Vec3 } from "../models/shapes"

export interface FixtureProps {
  readonly kit: MaterialKit
}

const ALONG_X: Vec3 = [0, 0, Math.PI / 2]
const ALONG_Z: Vec3 = [Math.PI / 2, 0, 0]

function jawFace(x: number, facing: "x" | "-x"): Bag {
  const face = x + (facing === "x" ? 0.016 : -0.016)
  return bag(
    {
      ground: [box([0.03, 0.3, 0.7], [x, 0.55, 0], 0.006)],
      rubber: line([face, 0.43, 0], [face, 0.67, 0], 9).map((point) =>
        box([0.004, 0.008, 0.66], point, 0),
      ),
    },
    screws(
      [
        [face, 0.55, -0.24],
        [face, 0.55, 0.24],
      ],
      0.022,
      facing,
    ),
  )
}

function viseBody(): Bag {
  const lugs = corners(1.9, 0.92, 0, "xz")
  return bag(
    {
      paint: [
        box([2.2, 0.22, 0.8], [0, 0.11, 0], 0.04),
        box([0.3, 0.5, 0.8], [-0.85, 0.47, 0], 0.035),
        ...lugs.map(([x, , z]) => box([0.26, 0.08, 0.14], [x, 0.04, z], 0.02)),
      ],
      ground: [
        box([2.0, 0.06, 0.5], [0, 0.25, 0], 0.01),
        ...[-0.22, 0.22].map((z) => box([0.8, 0.1, 0.06], [-0.3, 0.33, z], 0.01)),
        rod(0.05, 0.5, [1.3, 0.3, 0], ALONG_X, 24),
      ],
      oxide: [rod(0.1, 0.1, [1.1, 0.3, 0], ALONG_X, 32)],
      aluminum: [box([0.5, 0.18, 0.4], [-0.43, 0.47, 0], 0.012)],
    },
    jawFace(-0.685, "x"),
    bolts(
      lugs.map(([x, , z]) => [x, 0.09, z] as const),
      0.03,
      "y",
      "oxide",
    ),
  )
}

function viseJaw(): Bag {
  return bag({ paint: [box([0.3, 0.46, 0.8], [0.3, 0.45, 0], 0.035)] }, jawFace(0.135, "-x"))
}

function viseCrank(): Bag {
  return {
    oxide: [rod(0.075, 0.1, [0, 0, 0], ALONG_X, 24)],
    chrome: [rod(0.03, 0.6, [0, 0, 0], ALONG_Z, 16)],
    rubber: [
      turn(
        [
          [0, 0.23],
          [0.05, 0.23],
          [0.065, 0.3],
          [0.05, 0.37],
          [0, 0.37],
        ],
        [0, 0, 0],
        [Math.PI / 2, 0, 0],
        20,
      ),
    ],
  }
}

export function Vise({ kit }: FixtureProps) {
  const jaw = useRef<Group>(null)
  const crank = useRef<Group>(null)
  useFrame(({ clock }) => {
    const open = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 0.8)
    if (jaw.current !== null) jaw.current.position.x = 0.1 + open * 0.3
    if (crank.current !== null) crank.current.rotation.x = open * Math.PI * 4
  })
  return (
    <group position-y={-0.35}>
      <Assembly id="tool-vise-body" kit={kit} build={viseBody} />
      <group ref={jaw}>
        <Assembly id="tool-vise-jaw" kit={kit} build={viseJaw} />
      </group>
      <group ref={crank} position={[1.55, 0.3, 0]}>
        <Assembly id="tool-vise-crank" kit={kit} build={viseCrank} />
      </group>
    </group>
  )
}

const SLOTS = [-0.45, 0, 0.45]
const STRAPS = [-0.75, 0.75]

function clampBase(): Bag {
  const holes = [-0.9, -0.45, 0, 0.45, 0.9].flatMap((x) =>
    [-0.675, -0.225, 0.225, 0.675].map((z) => rod(0.03, 0.004, [x, 0.161, z], [0, 0, 0], 12)),
  )
  return bag(
    {
      steel: [box([2.2, 0.16, 1.5], [0, 0.08, 0], 0.025)],
      rubber: [...SLOTS.map((z) => box([2.2, 0.012, 0.1], [0, 0.162, z], 0)), ...holes],
      aluminum: [box([0.9, 0.14, 0.6], [0, 0.23, 0], 0.012)],
      oxide: [
        ...[-0.55, 0.55].map((x) => rod(0.045, 0.2, [x, 0.26, -0.38], [0, 0, 0], 20)),
        ...STRAPS.flatMap((x) => [
          box([0.12, 0.1, 0.16], [x * 1.13, 0.21, 0], 0.01),
          box([0.08, 0.07, 0.16], [x * 1.16, 0.295, 0], 0.01),
        ]),
      ],
    },
    screws(
      corners(2.2, 1.5, 0.08, "xz").map(([x, , z]) => [x, 0.16, z] as const),
      0.03,
      "y",
    ),
  )
}

function clampStraps(): Bag {
  return bag(
    {
      paint: STRAPS.map((x) => box([0.5, 0.06, 0.16], [x * 0.85, 0, 0], 0.02)),
      rubber: STRAPS.map((x) => box([0.2, 0.064, 0.05], [x * 0.88, 0, 0], 0.01)),
      ground: STRAPS.map((x) => rod(0.025, 0.36, [x, -0.1, 0], [0, 0, 0], 16)),
      chrome: STRAPS.map((x) => rod(0.055, 0.012, [x, 0.036, 0], [0, 0, 0], 20)),
    },
    bolts(
      STRAPS.map((x) => [x, 0.042, 0] as const),
      0.045,
      "y",
      "oxide",
    ),
  )
}

export function ClampPlate({ kit }: FixtureProps) {
  const clamp = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (clamp.current !== null)
      clamp.current.position.y = 0.36 + Math.max(0, Math.sin(clock.elapsedTime)) * 0.06
  })
  return (
    <group position-y={-0.25}>
      <Assembly id="tool-clamp-base" kit={kit} build={clampBase} />
      <group ref={clamp}>
        <Assembly id="tool-clamp-straps" kit={kit} build={clampStraps} />
      </group>
    </group>
  )
}

const PINS: readonly (readonly [number, number])[] = [
  [-0.6, -0.35],
  [0.6, -0.35],
  [0, 0.4],
]

const PIN = [
  [0, 0.12],
  [0.09, 0.12],
  [0.09, 0.16],
  [0.07, 0.17],
  [0.07, 0.28],
  [0.055, 0.3],
  [0, 0.3],
] as const

function restParts(): Bag {
  return bag(
    {
      graphite: [box([2.0, 0.12, 1.3], [0, 0.06, 0], 0.03)],
      ground: PINS.map(([x, z]) => turn(PIN, [x, 0, z], [0, 0, 0], 24)),
      paint: [-0.4, 0.4].map((x) => box([0.12, 0.3, 0.12], [x, 0.27, -0.58], 0.02)),
      aluminum: [box([1.4, 0.12, 0.9], [0, 0.36, 0], 0.014)],
    },
    screws(
      corners(2.0, 1.3, 0.09, "xz").map(([x, , z]) => [x, 0.12, z] as const),
      0.03,
      "y",
    ),
    screws(
      [-0.4, 0.4].map((x) => [x, 0.42, -0.58] as const),
      0.025,
      "y",
    ),
  )
}

export function RestPlate({ kit }: FixtureProps) {
  return (
    <group position-y={-0.2}>
      <Assembly id="tool-rest" kit={kit} build={restParts} />
    </group>
  )
}

function trayParts(): Bag {
  return {
    paint: [
      box([2.2, 0.06, 1.3], [0, 0.03, 0], 0.02),
      ...[-0.62, 0.62].map((z) => box([2.2, 0.32, 0.05], [0, 0.19, z], 0.02)),
      ...[-1.08, 1.08].map((x) => box([0.05, 0.32, 1.3], [x, 0.19, 0], 0.02)),
    ],
    rubber: [
      box([2.1, 0.03, 1.2], [0, 0.075, 0], 0.01),
      ...[-1.08, 1.08].map((x) => box([0.056, 0.06, 0.36], [x, 0.27, 0], 0.025)),
    ],
    aluminum: [-0.5, 0.45].map((x) => box([0.75, 0.12, 0.5], [x, 0.15, 0], 0.014, [0, x * 0.3, 0])),
  }
}

export function Tray({ kit }: FixtureProps) {
  return (
    <group position-y={-0.2}>
      <Assembly id="tool-tray" kit={kit} build={trayParts} />
    </group>
  )
}
