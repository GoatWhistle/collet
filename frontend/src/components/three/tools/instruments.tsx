"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { Assembly, type Bag, bag, place } from "../models/assembly"
import { corners, feet, screws, vent } from "../models/detail"
import { box, rod, turn, type Vec3 } from "../models/shapes"

export interface InstrumentProps {
  readonly kit: MaterialKit
}

const ALONG_X: Vec3 = [0, 0, -Math.PI / 2]
const ALONG_Z: Vec3 = [Math.PI / 2, 0, 0]

function profilometerParts(): Bag {
  return bag(
    feet(
      corners(1.8, 0.9, 0.12, "xz").map(([x, , z]) => [x, -0.04, z] as const),
      0.5,
    ),
    {
      graphite: [box([1.8, 0.14, 0.9], [0, 0.07, 0], 0.035)],
      aluminum: [box([0.9, 0.1, 0.5], [0.1, 0.19, 0], 0.014)],
      ground: [box([1.0, 0.02, 0.6], [0.1, 0.15, 0], 0.006)],
      chrome: [rod(0.07, 1.1, [-0.7, 0.69, -0.2], [0, 0, 0], 32)],
      oxide: [rod(0.11, 0.06, [-0.7, 0.17, -0.2], [0, 0, 0], 32)],
      paint: [box([0.5, 0.24, 0.3], [-0.5, 1.0, -0.1], 0.04)],
      lamp: [
        box([0.3, 0.01, 0.004], [-0.5, 0.94, 0.051], 0.001),
        box([0.4, 0.01, 0.004], [0.3, 0.1, 0.451], 0.001),
      ],
    },
    place(vent(0.3, 0.1, 4), [-0.751, 1.02, -0.1], [0, -Math.PI / 2, 0]),
    screws(
      corners(0.5, 0.24, 0.03, "xy").map(([x, y]) => [x - 0.5, y + 1.0, 0.051] as const),
      0.012,
      "z",
    ),
  )
}

function stylusParts(): Bag {
  return {
    ground: [
      rod(0.025, 0.8, [0.1, 0.98, -0.05], ALONG_X, 16),
      rod(0.008, 0.7, [0.48, 0.62, -0.05], [0, 0, 0], 10),
    ],
    oxide: [box([0.06, 0.08, 0.06], [0.48, 0.98, -0.05], 0.01)],
    stop: [rod(0.02, 0.03, [0.48, 0.27, -0.05], [0, 0, 0], 12, 0.004)],
  }
}

export function Profilometer({ kit }: InstrumentProps) {
  const arm = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (arm.current !== null) arm.current.position.x = Math.sin(clock.elapsedTime * 0.6) * 0.25
  })
  return (
    <group position-y={-0.5}>
      <Assembly id="tool-profilometer" kit={kit} build={profilometerParts} />
      <group ref={arm}>
        <Assembly id="tool-profilometer-arm" kit={kit} build={stylusParts} />
      </group>
    </group>
  )
}

const LENS_BASE = [
  [0, 0],
  [0.38, 0],
  [0.4, 0.02],
  [0.4, 0.07],
  [0.36, 0.1],
  [0.12, 0.11],
  [0, 0.11],
] as const

function lensParts(): Bag {
  return {
    graphite: [turn(LENS_BASE, [0, 0, 0], [0, 0, 0], 48)],
    rubber: [rod(0.39, 0.012, [0, 0.006, 0], [0, 0, 0], 48)],
    chrome: [
      rod(0.03, 1.0, [0, 0.6, 0], [0, 0, 0.25], 16),
      rod(0.03, 0.65, [-0.235, 1.389, 0], [0, 0, 0.347], 16),
    ],
    oxide: [
      rod(0.07, 0.08, [0, 0.13, 0], [0, 0, 0], 24),
      rod(0.05, 0.1, [-0.124, 1.084, 0], ALONG_Z, 20),
      rod(0.045, 0.1, [-0.345, 1.694, 0], ALONG_Z, 20),
    ],
    paint: [rod(0.04, 0.05, [-0.124, 1.084, 0.07], ALONG_Z, 16)],
  }
}

export function Lens({ kit }: InstrumentProps) {
  return (
    <group position-y={-0.9} rotation-y={0.4}>
      <Assembly id="tool-lens" kit={kit} build={lensParts} />
      <group position={[0.05, 1.55, 0]} rotation={[0, 0, -0.35]}>
        <mesh rotation-x={Math.PI / 2} material={kit.paint}>
          <torusGeometry args={[0.36, 0.06, 16, 48]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position-y={-0.03} material={kit.lamp}>
          <torusGeometry args={[0.36, 0.02, 8, 48]} />
        </mesh>
        <mesh position-x={0.47} rotation-z={Math.PI / 2} material={kit.rubber}>
          <cylinderGeometry args={[0.035, 0.035, 0.16, 16]} />
        </mesh>
        <mesh material={kit.glass}>
          <cylinderGeometry args={[0.32, 0.32, 0.015, 48]} />
        </mesh>
      </group>
    </group>
  )
}

const GRIP = [
  [0, -1.1],
  [0.1, -1.1],
  [0.125, -1.07],
  [0.125, -1.0],
  [0.11, -0.9],
  [0.12, -0.6],
  [0.135, -0.2],
  [0.13, -0.12],
  [0, -0.12],
] as const

function scraperParts(): Bag {
  return {
    rubber: [turn(GRIP, [0, 0, 0], [0, 0, 0], 32)],
    graphite: [-0.95, -0.4].map((y) => rod(0.128, 0.03, [0, y, 0], [0, 0, 0], 32)),
    aluminum: [
      turn(
        [
          [0, -0.13],
          [0.125, -0.13],
          [0.125, -0.05],
          [0.06, -0.02],
          [0, -0.02],
        ],
        [0, 0, 0],
        [0, 0, 0],
        32,
      ),
    ],
    ground: [rod(0.03, 1.1, [0, 0.5, 0], [0, 0, 0], 16)],
    oxide: [rod(0.045, 0.08, [0, 0.98, 0], [0, 0, 0], 16)],
  }
}

export function Scraper({ kit }: InstrumentProps) {
  return (
    <group rotation-z={0.5} position-y={-0.2}>
      <Assembly id="tool-scraper" kit={kit} build={scraperParts} />
      <mesh position={[0.12, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={kit.ground}>
        <torusGeometry args={[0.12, 0.022, 10, 24, Math.PI * 1.1]} />
      </mesh>
    </group>
  )
}
