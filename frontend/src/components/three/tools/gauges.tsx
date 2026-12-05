"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { Assembly, type Bag, bag } from "../models/assembly"
import { circle, screws } from "../models/detail"
import { Block, Rod } from "../models/primitives"
import { box, rod, turn, type Vec3 } from "../models/shapes"

export interface GaugeProps {
  readonly kit: MaterialKit
}

const FACE: Vec3 = [Math.PI / 2, 0, 0]
const ALONG_X: Vec3 = [0, 0, -Math.PI / 2]

function dialTicks(radius: number, count: number, depth: number, at: Vec3): Bag {
  return {
    graphite: circle(count, radius, 0, "xy").map(([x, y]) =>
      box([0.008, radius * 0.16, 0.004], [at[0] + x, at[1] + y, at[2] + depth], 0, [
        0,
        0,
        Math.atan2(y, x) - Math.PI / 2,
      ]),
    ),
  }
}

function caliperFrame(): Bag {
  return {
    graphite: [box([2.2, 0.01, 0.04], [0.3, 0.04, 0.003], 0)],
    steel: [
      box([0.16, 0.62, 0.035], [-1.02, -0.36, 0], 0.012),
      box([0.08, 0.12, 0.03], [-1.0, -0.72, 0], 0.01),
      box([0.1, 0.3, 0.035], [-1.02, 0.2, 0], 0.012),
    ],
    chrome: [box([0.04, 0.17, 0.04], [1.49, 0, 0], 0.008)],
  }
}

function caliperSlider(): Bag {
  return bag(
    {
      steel: [
        box([0.5, 0.32, 0.08], [-0.9, 0.02, 0.02], 0.022),
        box([0.14, 0.52, 0.035], [-1.1, -0.34, 0], 0.012),
        box([0.07, 0.12, 0.03], [-1.08, -0.66, 0], 0.01),
        box([0.08, 0.26, 0.035], [-1.1, 0.24, 0], 0.01),
      ],
      chrome: [
        rod(0.125, 0.04, [-0.9, 0.04, 0.077], FACE, 40),
        rod(0.024, 0.06, [-0.78, 0.2, 0.02], [0, 0, 0], 16),
      ],
      aluminum: [rod(0.104, 0.034, [-0.9, 0.04, 0.074], FACE, 40)],
      oxide: [rod(0.016, 0.012, [-0.9, 0.04, 0.094], FACE, 16)],
    },
    dialTicks(0.085, 20, 0.092, [-0.9, 0.04, 0]),
    screws(
      [
        [-1.1, 0.12, 0.062],
        [-0.7, 0.12, 0.062],
      ],
      0.014,
      "z",
    ),
  )
}

export function Caliper({ kit }: GaugeProps) {
  const slider = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (slider.current !== null)
      slider.current.position.x = 0.35 + Math.sin(clock.elapsedTime * 0.7) * 0.3
  })
  return (
    <group rotation-x={-0.25}>
      <Block size={[2.6, 0.16, 0.035]} at={[0.2, 0, 0]} material={kit.scale} radius={0.006} />
      <Assembly id="tool-caliper" kit={kit} build={caliperFrame} />
      <group ref={slider}>
        <Assembly id="tool-caliper-slider" kit={kit} build={caliperSlider} />
        <Block size={[0.12, 0.012, 0.005]} at={[-0.9, 0.08, 0.098]} material={kit.lamp} />
        <Rod
          radius={0.045}
          length={0.03}
          at={[-0.64, -0.13, 0.02]}
          rotation={[...FACE]}
          material={kit.knurl}
          segments={32}
        />
      </group>
    </group>
  )
}

const THIMBLE = [
  [0, 0.375],
  [0.1, 0.375],
  [0.13, 0.42],
  [0.13, 0.82],
  [0.11, 0.83],
  [0, 0.83],
] as const

function micrometerFrame(): Bag {
  return bag(
    {
      paint: [
        box([0.16, 0.9, 0.12], [-0.7, -0.05, 0], 0.04),
        box([0.9, 0.16, 0.12], [-0.33, -0.43, 0], 0.04),
        box([0.2, 0.5, 0.12], [0.05, -0.2, 0], 0.04),
      ],
      rubber: [box([0.17, 0.5, 0.126], [-0.7, -0.08, 0], 0.03)],
      ground: [
        rod(0.04, 0.14, [-0.55, 0.32, 0], ALONG_X, 20),
        rod(0.04, 0.5, [-0.15, 0.32, 0], ALONG_X, 20),
      ],
      coated: [rod(0.041, 0.012, [-0.485, 0.32, 0], ALONG_X, 20)],
      aluminum: [rod(0.09, 0.55, [0.4, 0.32, 0], ALONG_X, 32)],
      graphite: [
        box([0.52, 0.004, 0.008], [0.4, 0.41, 0], 0),
        ...Array.from({ length: 11 }, (_, index) =>
          box([0.004, index % 5 === 0 ? 0.03 : 0.018, 0.008], [0.16 + index * 0.045, 0.405, 0], 0),
        ),
      ],
      oxide: [box([0.08, 0.05, 0.06], [0.05, 0.08, 0.04], 0.012)],
    },
    screws([[0.05, 0.08, 0.072]], 0.014, "z"),
  )
}

function micrometerThimble(): Bag {
  return {
    ground: [turn(THIMBLE, [0, 0, 0], ALONG_X, 40)],
    graphite: Array.from({ length: 25 }, (_, index) => {
      const angle = (index / 25) * Math.PI * 2
      return box(
        [index % 5 === 0 ? 0.05 : 0.03, 0.004, 0.004],
        [0.445, Math.cos(angle) * 0.13, Math.sin(angle) * 0.13],
        0,
        [angle, 0, 0],
      )
    }),
    chrome: [rod(0.06, 0.03, [1.035, 0, 0], ALONG_X, 24)],
  }
}

export function Micrometer({ kit }: GaugeProps) {
  const thimble = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (thimble.current === null) return
    thimble.current.rotation.x = t * 1.4
    thimble.current.position.x = 0.15 + Math.sin(t * 0.5) * 0.12
  })
  return (
    <group position-x={-0.3}>
      <Assembly id="tool-micrometer" kit={kit} build={micrometerFrame} />
      <group ref={thimble} position-y={0.32}>
        <Assembly id="tool-micrometer-thimble" kit={kit} build={micrometerThimble} />
        <Rod
          radius={0.1}
          length={0.2}
          at={[0.92, 0, 0]}
          rotation={[...ALONG_X]}
          material={kit.knurl}
          segments={24}
        />
      </group>
    </group>
  )
}

function boreParts(): Bag {
  return bag(
    {
      ground: [
        rod(0.09, 0.25, [0, 0.12, 0], [0, 0, 0], 32),
        rod(0.07, 0.3, [0, 1.85, 0], [0, 0, 0], 32),
      ],
      coated: [rod(0.03, 0.24, [0, 0.12, 0], ALONG_X, 16)],
      rubber: [rod(0.06, 1.5, [0, 1.0, 0], [0, 0, 0], 24)],
      graphite: Array.from({ length: 8 }, (_, index) =>
        rod(0.064, 0.025, [0, 0.4 + index * 0.16, 0], [0, 0, 0], 24),
      ),
      chrome: [
        rod(0.3, 0.12, [0, 2.2, 0], FACE, 48),
        rod(0.03, 0.16, [0, 2.56, 0], [0, 0, 0], 16),
        rod(0.05, 0.05, [0, 2.65, 0], [0, 0, 0], 20),
      ],
      aluminum: [rod(0.26, 0.1, [0, 2.2, 0], FACE, 48)],
      oxide: [rod(0.025, 0.02, [0, 2.2, 0.065], FACE, 16)],
    },
    dialTicks(0.21, 40, 0.056, [0, 2.2, 0]),
    screws([[0.07, 1.9, 0]], 0.02, "x"),
  )
}

export function BoreGauge({ kit }: GaugeProps) {
  const needle = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (needle.current !== null) needle.current.rotation.z = Math.sin(clock.elapsedTime * 1.3) * 0.6
  })
  return (
    <group position-y={-1.25}>
      <Assembly id="tool-bore-gauge" kit={kit} build={boreParts} />
      <group ref={needle} position={[0, 2.2, 0.062]}>
        <Block size={[0.02, 0.22, 0.01]} at={[0, 0.09, 0]} material={kit.lamp} />
      </group>
    </group>
  )
}
