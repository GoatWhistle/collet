"use client"

import type { MaterialKit } from "../../materials/kit"
import { Assembly, type Bag, bag } from "../assembly"
import { corners, frame, screws, shifted } from "../detail"
import { Rod, Screen } from "../primitives"
import { box, moved, rod, turn, type Vec3 } from "../shapes"

const FACE: Vec3 = [Math.PI / 2, 0, 0]

const KEYS = [-0.135, -0.095, -0.055, -0.015].flatMap((x) =>
  [-0.085, -0.122, -0.159, -0.196].map((y) => [x, y] as const),
)

const WHEEL = [
  [0, 0],
  [0.046, 0],
  [0.046, 0.014],
  [0.04, 0.02],
  [0, 0.02],
] as const

const MUSHROOM = [
  [0, 0],
  [0.016, 0],
  [0.016, 0.014],
  [0.03, 0.02],
  [0.028, 0.032],
  [0, 0.036],
] as const

const JOG: Vec3 = [0.09, -0.115, 0.044]

function consoleParts(): Bag {
  return bag(
    {
      graphite: [box([0.44, 0.56, 0.08], [0, 0, 0], 0.028)],
      oxide: [
        box([0.36, 0.25, 0.006], [0, 0.11, 0.041], 0.005),
        box([0.4, 0.2, 0.006], [0, -0.14, 0.041], 0.005),
        ...KEYS.map(([x, y]) => box([0.037, 0.031, 0.004], [x, y, 0.045], 0.001)),
        turn(WHEEL, JOG, FACE, 40),
        rod(0.018, 0.008, [0.06, -0.195, 0.046], FACE, 24),
        rod(0.018, 0.008, [0.1, -0.195, 0.046], FACE, 24),
        turn(WHEEL, [0.155, -0.075, 0.042], FACE, 24),
      ],
      rubber: [
        ...moved(frame(0.35, 0.24, 0.012, 0.006), [0, 0.11, 0.045]),
        ...KEYS.map(([x, y]) => box([0.032, 0.026, 0.012], [x, y, 0.05], 0.004)),
        rod(0.007, 0.022, [JOG[0] + 0.03, JOG[1], JOG[2] + 0.03], FACE, 16),
        rod(0.009, 0.02, [0.155, -0.075, 0.07], FACE, 12),
      ],
      chrome: [rod(0.026, 0.004, [JOG[0], JOG[1], JOG[2] + 0.022], FACE, 32)],
      go: [rod(0.013, 0.014, [0.06, -0.195, 0.052], FACE, 20)],
      warning: [
        rod(0.013, 0.014, [0.1, -0.195, 0.052], FACE, 20),
        rod(0.038, 0.008, [0.155, -0.15, 0.046], FACE, 32),
      ],
      stop: [turn(MUSHROOM, [0.155, -0.15, 0.05], FACE, 32)],
    },
    screws(shifted(corners(0.44, 0.56, 0.022, "xy"), [0, 0, 0.041]), 0.006, "z"),
  )
}

export function Console({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Assembly id="console" kit={kit} build={consoleParts} />
      <Screen size={[0.33, 0.22]} at={[0, 0.11, 0.046]} material={kit.screen} />
      <Rod
        radius={0.047}
        length={0.012}
        at={[JOG[0], JOG[1], JOG[2] + 0.008]}
        rotation={[...FACE]}
        material={kit.knurl}
        segments={48}
      />
    </group>
  )
}

function armParts(): Bag {
  return {
    paint: [rod(0.028, 0.52, [-0.14, -0.13, -0.12], [0, 0, Math.PI / 2.4], 24)],
    oxide: [rod(0.04, 0.07, [0.08, -0.07, -0.07], [0, 0, 0], 32)],
    ground: [rod(0.046, 0.016, [0.08, -0.02, -0.07], [0, 0, 0], 32)],
  }
}

export function MillPendant({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position={[1.34, 1.5, 0.64]} rotation={[0, -0.55, 0]}>
      <Assembly id="mill-pendant-arm" kit={kit} build={armParts} />
      <Console kit={kit} />
    </group>
  )
}

const LENS = [
  [0, 0],
  [0.044, 0],
  [0.044, 0.066],
  [0, 0.066],
] as const

function stackParts(): Bag {
  return {
    oxide: [
      rod(0.05, 0.012, [0, 0.006, 0], [0, 0, 0], 32),
      rod(0.05, 0.02, [0, 0.17, 0], [0, 0, 0], 32),
      ...[0.252, 0.327].map((y) => rod(0.046, 0.009, [0, y, 0], [0, 0, 0], 32)),
      rod(0.048, 0.025, [0, 0.41, 0], [0, 0, 0], 32, 0.03),
    ],
    chrome: [rod(0.018, 0.16, [0, 0.08, 0], [0, 0, 0], 20)],
    stop: [turn(LENS, [0, 0.181, 0], [0, 0, 0], 32)],
    warning: [turn(LENS, [0, 0.256, 0], [0, 0, 0], 32)],
    go: [turn(LENS, [0, 0.331, 0], [0, 0, 0], 32)],
  }
}

export function StackLight({ kit }: { readonly kit: MaterialKit }) {
  return <Assembly id="stack-light" kit={kit} build={stackParts} />
}
