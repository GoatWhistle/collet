"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { ContactShadow } from "../stage/floor"
import { Assembly, type Bag, bag, place } from "./assembly"
import { bolts, corners, handle } from "./detail"
import { box, rod, turn, type Vec3 } from "./shapes"

export interface CartProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const WHEELS = [
  [-0.5, -0.32],
  [0.5, -0.32],
  [-0.5, 0.32],
  [0.5, 0.32],
] as const

const PARTS = [-0.27, 0.03, 0.33]
const AXLE: Vec3 = [Math.PI / 2, 0, 0]

const TIRE = [
  [0, -0.022],
  [0.055, -0.022],
  [0.07, -0.01],
  [0.07, 0.01],
  [0.055, 0.022],
  [0, 0.022],
] as const

const SWIVEL = [
  [0, 0],
  [0.045, 0],
  [0.045, 0.012],
  [0.03, 0.022],
  [0, 0.022],
] as const

function caster(x: number, z: number): Bag {
  return place(
    bag(
      {
        rubber: [turn(TIRE, [0, 0.07, 0], AXLE, 28)],
        chrome: [rod(0.03, 0.05, [0, 0.07, 0], AXLE, 20)],
        steel: [
          ...[-0.032, 0.032].map((side) => box([0.05, 0.1, 0.006], [0.01, 0.11, side], 0.002)),
          turn(SWIVEL, [0.01, 0.16, 0], [0, 0, 0], 24),
        ],
      },
      bolts(
        [
          [0, 0.07, 0.036],
          [0, 0.07, -0.036],
        ],
        0.012,
        "z",
        "oxide",
      ),
    ),
    [x, 0, z],
  )
}

function cartParts(): Bag {
  const lips = [-0.4, 0.4].map((z) => box([1.25, 0.04, 0.02], [0, 0.66, z], 0.008))
  return bag(
    ...WHEELS.map(([x, z]) => caster(x, z)),
    {
      trim: [box([1.25, 0.05, 0.8], [0, 0.2, 0], 0.016)],
      bellows: [box([1.17, 0.008, 0.72], [0, 0.229, 0], 0.002)],
      paint: [
        box([1.25, 0.05, 0.8], [0, 0.62, 0], 0.016),
        ...lips,
        box([0.02, 0.04, 0.8], [0.615, 0.66, 0], 0.008),
      ],
      ground: WHEELS.map(([x, z]) => rod(0.02, 0.42, [x * 1.17, 0.41, z * 1.17], [0, 0, 0], 20)),
      chrome: [-0.3, 0.3].map((z) => rod(0.016, 0.5, [-0.66, 0.86, z], [0, 0, 0.12], 20)),
      rubber: [
        rod(0.022, 0.5, [-0.69, 1.1, 0], AXLE, 24),
        box([0.88, 0.012, 0.56], [0.05, 0.736, 0], 0.003),
      ],
      oxide: [
        box([0.94, 0.09, 0.62], [0.05, 0.69, 0], 0.016),
        ...[-0.3, 0.3].map((z) => rod(0.024, 0.03, [-0.69, 1.1, z], AXLE, 20)),
        box([0.24, 0.1, 0.3], [0.3, 0.275, 0.1], 0.014),
      ],
      aluminum: PARTS.map((x) => box([0.22, 0.07, 0.16], [x, 0.777, 0], 0.006)),
      graphite: [box([0.3, 0.14, 0.2], [-0.2, 0.3, -0.15], 0.014)],
    },
    bolts(
      corners(1.17, 0.72, 0, "xz").map(([x, , z]) => [x, 0.645, z] as const),
      0.012,
      "y",
    ),
    place(handle(0.16, "ground"), [0.3, 0.275, 0.25], [0, 0, Math.PI / 2]),
  )
}

export function Cart({ kit, animate = true, phase = 0 }: CartProps) {
  const body = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (body.current === null) return
    const t = clock.elapsedTime * 0.7 + phase
    body.current.position.x = animate ? Math.sin(t) * 0.25 : 0
  })

  return (
    <group ref={body}>
      <ContactShadow size={[1.3, 0.85]} soft={0.4} />
      <Assembly id="cart" kit={kit} build={cartParts} />
    </group>
  )
}
