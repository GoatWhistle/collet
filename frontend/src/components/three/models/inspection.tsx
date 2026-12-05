"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { ContactShadow } from "../stage/floor"
import { Assembly, type Bag, bag, place } from "./assembly"
import { feet, line, plate, screws, shifted } from "./detail"
import { Screen } from "./primitives"
import { box, rod, turn } from "./shapes"

export interface InspectionProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const LEGS = [
  [-0.66, -0.46],
  [0.66, -0.46],
  [-0.66, 0.46],
  [0.66, 0.46],
] as const

const PROBE = [
  [0, -0.44],
  [0.004, -0.426],
  [0.003, -0.35],
  [0.012, -0.34],
  [0.012, -0.325],
  [0.024, -0.315],
  [0.026, -0.29],
  [0.03, -0.28],
  [0.03, -0.245],
  [0, -0.245],
] as const

function standParts(): Bag {
  const inserts = [-0.5, -0.25, 0, 0.25, 0.5].flatMap((x) =>
    [-0.4, -0.2, 0.2, 0.4].map((z) => rod(0.012, 0.002, [x, 0.904, z], [0, 0, 0], 12)),
  )
  return bag(
    feet(
      LEGS.map(([x, z]) => [x, 0, z] as const),
      0.8,
    ),
    {
      paint: LEGS.map(([x, z]) => box([0.09, 0.62, 0.09], [x, 0.37, z], 0.016)),
      trim: [
        box([1.42, 0.08, 1.02], [0, 0.66, 0], 0.018),
        box([1.3, 0.05, 0.9], [0, 0.2, 0], 0.014),
      ],
      graphite: [box([0.5, 0.3, 0.4], [-0.3, 0.38, 0], 0.024)],
      lamp: [box([0.46, 0.012, 0.004], [-0.3, 0.44, 0.202], 0.001)],
      cast: [box([1.6, 0.2, 1.2], [0, 0.8, 0], 0.024)],
      oxide: [box([1.5, 0.004, 1.1], [0, 0.902, 0], 0)],
      rubber: inserts,
      ground: [-0.72, 0.72].map((x) => box([0.07, 0.03, 1.16], [x, 0.915, 0], 0.006)),
      aluminum: [box([0.5, 0.085, 0.3], [0, 0.9475, 0], 0.006)],
    },
    place(plate(0.16, 0.05), [0.3, 0.42, 0.202]),
  )
}

function bridgeParts(): Bag {
  return bag(
    {
      paint: [
        ...[-0.72, 0.72].map((x) => box([0.1, 0.84, 0.16], [x, 1.35, 0], 0.026)),
        box([1.6, 0.14, 0.16], [0, 1.8, 0], 0.03),
      ],
      trim: [-0.72, 0.72].map((x) => box([0.13, 0.05, 0.26], [x, 0.955, 0], 0.014)),
      oxide: [-0.72, 0.72].map((x) => box([0.11, 0.012, 0.22], [x, 0.927, 0], 0.003)),
      ground: [box([1.4, 0.02, 0.012], [0, 1.8, 0.086], 0.003)],
      bellows: [box([1.3, 0.04, 0.05], [0, 1.9, -0.02], 0.006)],
    },
    screws(line([-0.7, 1.84, 0.081], [0.7, 1.84, 0.081], 8), 0.007, "z"),
  )
}

function carriageParts(): Bag {
  return bag(
    {
      trim: [box([0.22, 0.3, 0.24], [0, 1.82, 0.05], 0.03)],
      lamp: [box([0.16, 0.012, 0.005], [0, 1.76, 0.172], 0.001)],
      paint: [box([0.09, 0.5, 0.09], [0, 2.2, 0.05], 0.016)],
    },
    screws(shifted(line([-0.08, 1.9, 0], [0.08, 1.9, 0], 2), [0, 0, 0.171]), 0.007, "z"),
  )
}

function quillParts(): Bag {
  return {
    ground: [box([0.06, 0.5, 0.06], [0, 0, 0], 0.008)],
    oxide: [rod(0.03, 0.03, [0, -0.255, 0], [0, 0, 0], 32)],
    chrome: [turn(PROBE, [0, 0, 0], [0, 0, 0], 32)],
  }
}

function monitorParts(): Bag {
  return {
    chrome: [rod(0.022, 0.5, [0, -0.2, -0.03], [0, 0, 0], 20)],
    oxide: [
      rod(0.09, 0.02, [0, -0.45, -0.03], [0, 0, 0], 32),
      box([0.26, 0.03, 0.14], [0, -0.43, 0.2], 0.01),
    ],
    graphite: [box([0.48, 0.32, 0.03], [0, 0.12, 0], 0.014)],
    rubber: [rod(0.012, 0.07, [0.06, -0.38, 0.2], [0, 0, 0], 16)],
  }
}

export function Inspection({ kit, animate = true, phase = 0 }: InspectionProps) {
  const bridge = useRef<Group>(null)
  const carriage = useRef<Group>(null)
  const quill = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = animate ? clock.elapsedTime * 0.6 + phase : 0
    if (bridge.current !== null) bridge.current.position.z = Math.sin(t) * 0.28
    if (carriage.current !== null) carriage.current.position.x = Math.sin(t * 1.7 + 0.6) * 0.35
    if (quill.current !== null)
      quill.current.position.y = 1.55 - Math.max(0, Math.sin(t * 2.3)) * 0.12
  })

  return (
    <group>
      <ContactShadow size={[1.6, 1.2]} soft={0.6} />
      <Assembly id="cmm-stand" kit={kit} build={standParts} />
      <group ref={bridge}>
        <Assembly id="cmm-bridge" kit={kit} build={bridgeParts} />
        <group ref={carriage}>
          <Assembly id="cmm-carriage" kit={kit} build={carriageParts} />
          <group ref={quill} position={[0, 1.55, 0.05]}>
            <Assembly id="cmm-quill" kit={kit} build={quillParts} />
            <mesh position={[0, -0.44, 0]} material={kit.stop} dispose={null}>
              <sphereGeometry args={[0.012, 16, 16]} />
            </mesh>
          </group>
        </group>
      </group>
      <group position={[1.0, 1.05, 0.3]} rotation={[0, -0.5, 0]}>
        <Assembly id="cmm-monitor" kit={kit} build={monitorParts} />
        <Screen size={[0.43, 0.27]} at={[0, 0.125, 0.018]} material={kit.screen} />
      </group>
    </group>
  )
}
