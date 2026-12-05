"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { ContactShadow } from "../stage/floor"
import { Assembly, type Bag, bag, place } from "./assembly"
import { approach } from "./axes"
import {
  bolts,
  circle,
  corners,
  feet,
  handle,
  hose,
  line,
  motor,
  plate,
  screws,
  seams,
  shifted,
  vent,
} from "./detail"
import { Console, StackLight } from "./mill"
import { Rod, Turned } from "./primitives"
import { box, rod, turn, type Vec3 } from "./shapes"

export interface DrillProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const HOLES = [-0.18, -0.06, 0.06, 0.18]
const SIDEWAYS: Vec3 = [0, 0, Math.PI / 2]

const CHUCK = [
  [0, -0.335],
  [0.05, -0.335],
  [0.05, -0.37],
  [0.044, -0.41],
  [0.026, -0.425],
  [0, -0.425],
] as const

const QUILL = [
  [0, -0.19],
  [0.066, -0.19],
  [0.066, -0.205],
  [0.06, -0.212],
  [0.06, -0.33],
  [0.05, -0.34],
  [0, -0.34],
] as const

function headParts(): Bag {
  const spokes = [0, 1, 2].map((index) => (index * Math.PI * 2) / 3)
  return bag(
    {
      paint: [box([0.36, 0.42, 0.66], [0, 0, -0.18], 0.05)],
      trim: [
        box([0.3, 0.1, 0.5], [0, 0.25, -0.16], 0.04),
        box([0.26, 0.2, 0.014], [0, 0.03, 0.152], 0.006),
      ],
      cast: [rod(0.155, 0.36, [0, 0, -0.36], [0, 0, 0], 48)],
      lamp: [box([0.18, 0.01, 0.005], [0, -0.03, 0.16], 0.001)],
      ground: [
        turn(QUILL, [0, 0, 0.02], [0, 0, 0], 40),
        rod(0.018, 0.1, [0.21, -0.02, -0.1], SIDEWAYS, 16),
        ...spokes.map((angle) =>
          rod(
            0.008,
            0.16,
            [0.27, -0.02 + Math.cos(angle) * 0.08, -0.1 + Math.sin(angle) * 0.08],
            [angle, 0, 0],
            12,
          ),
        ),
      ],
      rubber: spokes.map((angle) =>
        rod(
          0.022,
          0.04,
          [0.27, -0.02 + Math.cos(angle) * 0.17, -0.1 + Math.sin(angle) * 0.17],
          [angle, 0, 0],
          16,
        ),
      ),
      oxide: [rod(0.04, 0.03, [0.26, -0.02, -0.1], SIDEWAYS, 24)],
      light: [rod(0.072, 0.008, [0, -0.2, 0.02], [0, 0, 0], 40)],
    },
    screws(shifted(corners(0.26, 0.2, 0.02, "xy"), [0, 0.03, 0.159]), 0.007, "z"),
    place(vent(0.4, 0.2, 7), [-0.181, 0.02, -0.25], [0, -Math.PI / 2, 0]),
    place(motor(0.11, 0.26), [0, 0.3, -0.3]),
    hose([0.12, -0.2, 0.1], [0.2, -0.3, 0.14], [0.05, -0.38, 0.06], 9, 0.011),
  )
}

function frameParts(): Bag {
  return bag(
    feet(shifted(corners(1.22, 1.02, 0.1, "xz"), [0, 0, 0])),
    {
      oxide: [
        box([1.22, 0.1, 1.02], [0, 0.07, 0], 0.01),
        box([0.02, 0.5, 0.08], [0.125, 1.4, -0.36], 0.004),
        turn(
          [
            [0, 2.41],
            [0.125, 2.41],
            [0.11, 2.45],
            [0, 2.46],
          ],
          [0, 0, 0],
          [0, 0, 0],
          40,
        ),
      ],
      trim: [box([1.25, 0.66, 1.05], [0, 0.45, 0], 0.03)],
      paint: [box([0.9, 0.3, 0.012], [0, 0.45, 0.528], 0.005)],
      cast: [
        box([1.27, 0.04, 1.07], [0, 0.79, 0], 0.014),
        rod(0.16, 0.1, [0, 0.86, -0.36], [0, 0, 0], 48),
      ],
      ground: [
        rod(0.12, 1.62, [0, 1.6, -0.36], [0, 0, 0], 48),
        ...line([0.136, 1.17, -0.36], [0.136, 1.63, -0.36], 16).map((point) =>
          box([0.012, 0.012, 0.07], point, 0),
        ),
      ],
      rubber: seams([
        [
          [-0.626, 0.15, 0.2],
          [-0.626, 0.76, 0.2],
        ],
        [
          [0.626, 0.15, 0.2],
          [0.626, 0.76, 0.2],
        ],
      ]),
    },
    bolts(shifted(circle(6, 0.14, 0), [0, 0.91, -0.36]), 0.012, "y"),
    place(handle(0.2), [0.32, 0.45, 0.534]),
    screws(shifted(corners(0.9, 0.3, 0.03, "xy"), [0, 0.45, 0.534]), 0.008, "z"),
    place(vent(0.5, 0.3, 8), [-0.626, 0.45, -0.1], [0, -Math.PI / 2, 0]),
    place(plate(0.22, 0.06), [-0.3, 0.68, 0.527]),
  )
}

function tableParts(): Bag {
  return bag(
    {
      table: [box([0.92, 0.05, 0.52], [0, 0.835, 0.05], 0.008)],
      cast: [box([0.56, 0.035, 0.24], [0, 0.877, 0.05], 0.008)],
      aluminum: [box([0.5, 0.06, 0.2], [0, 0.925, 0.05], 0.004)],
      ground: [-0.27, 0.27].map((x) => box([0.03, 0.07, 0.24], [x, 0.92, 0.05], 0.005)),
    },
    bolts(
      [-0.27, 0.27].flatMap((x) => [[x, 0.955, -0.03] as const, [x, 0.955, 0.13] as const]),
      0.01,
      "y",
      "oxide",
    ),
  )
}

export function Drill({ kit, animate = true, phase = 0 }: DrillProps) {
  const head = useRef<Group>(null)
  const table = useRef<Group>(null)
  const motion = useRef({ x: 0, z: 0 })

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime * 0.8 + phase
    const index = Math.floor(t) % HOLES.length
    const local = t - Math.floor(t)
    const plunge = animate ? Math.max(0, Math.sin(local * Math.PI)) * 0.12 : 0
    motion.current.x = approach(motion.current.x, animate ? (HOLES[index] ?? 0) : 0, delta, 8)
    motion.current.z = approach(motion.current.z, plunge, delta, 14)
    if (table.current !== null) table.current.position.x = -motion.current.x
    if (head.current !== null) head.current.position.y = 1.62 - motion.current.z
    const spin = kit.tool.uniforms.uSpin
    if (spin !== undefined) spin.value = animate ? 60 : 0
  })

  return (
    <group>
      <ContactShadow size={[1.4, 1.2]} soft={0.6} />
      <Assembly id="drill-frame" kit={kit} build={frameParts} />
      <group ref={table}>
        <Assembly id="drill-table" kit={kit} build={tableParts} />
      </group>
      <group ref={head} position={[0, 1.62, 0]}>
        <Assembly id="drill-head" kit={kit} build={headParts} />
        <Turned profile={CHUCK} at={[0, 0, 0.02]} material={kit.knurl} segments={40} />
        <Rod radius={0.012} length={0.14} at={[0, -0.47, 0.02]} material={kit.tool} />
        <Rod radius={0.003} top={0.012} length={0.02} at={[0, -0.55, 0.02]} material={kit.tool} />
      </group>
      <group position={[0.78, 1.25, 0.36]} rotation={[0, -0.5, 0]} scale={0.8}>
        <Rod radius={0.03} length={0.9} at={[0, -0.7, -0.05]} material={kit.paint} />
        <Console kit={kit} />
      </group>
      <group position={[-0.5, 0.81, -0.42]} scale={0.8}>
        <StackLight kit={kit} />
      </group>
    </group>
  )
}
