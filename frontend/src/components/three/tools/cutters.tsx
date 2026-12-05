"use client"

import type { MaterialKit } from "../materials/kit"
import { Assembly, type Bag, bag, place } from "../models/assembly"
import { screws } from "../models/detail"
import { Rod } from "../models/primitives"
import { box, rod, turn, type Vec3 } from "../models/shapes"
import { Flutes, Shank, shankOf, TOOL_MM, useSpec } from "./shank"

export { TOOL_MM }

export interface CutterProps {
  readonly kit: MaterialKit
  readonly diameter: number
  readonly length: number
}

export function EndMill({ kit, diameter, length }: CutterProps) {
  const radius = (diameter / 2) * TOOL_MM
  const flute = length * TOOL_MM
  const shank = shankOf(diameter)
  const spec = useSpec({
    radius,
    length: flute,
    flutes: 3,
    depth: 0.34,
    turns: (flute * Math.tan(0.62)) / radius,
    lead: 0.015,
  })
  return (
    <group position-y={-(shank + flute) / 2}>
      <Shank kit={kit} radius={radius} length={shank} />
      <Rod
        radius={radius * 0.96}
        length={radius * 0.3}
        at={[0, shank + radius * 0.05, 0]}
        material={kit.coated}
        segments={48}
      />
      <Flutes material={kit.coated} spec={spec} at={shank} />
    </group>
  )
}

export function TwistDrill({ kit, diameter, length }: CutterProps) {
  const radius = (diameter / 2) * TOOL_MM
  const flute = length * TOOL_MM
  const shank = shankOf(diameter)
  const spec = useSpec({
    radius,
    length: flute,
    flutes: 2,
    depth: 0.46,
    turns: (flute * Math.tan(0.52)) / radius,
    lead: (radius * 0.6) / flute,
  })
  return (
    <group position-y={-(shank + flute) / 2}>
      <Shank kit={kit} radius={radius} length={shank} />
      <Flutes material={kit.coated} spec={spec} at={shank} />
    </group>
  )
}

export function Reamer({ kit, diameter, length }: CutterProps) {
  const radius = (diameter / 2) * TOOL_MM
  const flute = length * TOOL_MM
  const shank = shankOf(diameter) * 1.15
  const neck = shank * 0.25
  const spec = useSpec({
    radius,
    length: flute,
    flutes: 6,
    depth: 0.16,
    turns: 0.35,
    lead: (radius * 0.2) / flute,
    floor: 0.8,
  })
  return (
    <group position-y={-(shank + neck + flute) / 2}>
      <Shank kit={kit} radius={radius * 0.92} length={shank} material={kit.oxide} />
      <Rod
        radius={radius * 0.62}
        length={neck}
        at={[0, shank + neck / 2, 0]}
        material={kit.ground}
        bevel={radius * 0.12}
      />
      <Flutes material={kit.ground} spec={spec} at={shank + neck} />
    </group>
  )
}

const INSERTS = 6
const RAKE: Vec3 = [0.25, 0, 0.12]

function pocket(radius: number, top: number, insert: number, index: number): Bag {
  const seat: Vec3 = [radius * 0.9, top - insert * 0.45, 0]
  return place(
    bag(
      {
        rubber: [
          box(
            [radius * 0.26, insert, radius * 0.24],
            [radius * 0.84, top - insert * 0.55, radius * 0.08],
            0.01,
          ),
        ],
        coated: [box([insert * 0.9, insert, insert * 0.3], seat, insert * 0.08, RAKE)],
      },
      place(screws([[0, 0, insert * 0.16]], insert * 0.13, "z"), seat, RAKE),
    ),
    [0, 0, 0],
    [0, (index / INSERTS) * Math.PI * 2, 0],
  )
}

function faceMillParts(radius: number, body: number, hub: number, insert: number): Bag {
  const top = hub + body
  return bag(
    {
      ground: [
        turn(
          [
            [0, 0],
            [radius * 0.38, 0],
            [radius * 0.42, hub * 0.06],
            [radius * 0.42, hub],
            [0, hub],
          ],
          [0, 0, 0],
          [0, 0, 0],
          48,
        ),
      ],
      oxide: [rod(radius * 0.5, hub * 0.08, [0, hub * 0.6, 0], [0, 0, 0], 48)],
      steel: [
        turn(
          [
            [0, hub],
            [radius * 0.86, hub],
            [radius * 0.92, hub + body * 0.2],
            [radius * 0.98, top - body * 0.12],
            [radius * 0.98, top],
            [radius * 0.32, top],
            [radius * 0.32, top - body * 0.08],
            [0, top - body * 0.08],
          ],
          [0, 0, 0],
          [0, 0, 0],
          64,
        ),
      ],
      graphite: [
        rod(radius * 0.24, body * 0.06, [0, top - body * 0.05, 0], [0, 0, 0], 40),
        ...[-1, 1].map((side) =>
          box(
            [radius * 0.1, body * 0.1, radius * 0.16],
            [side * radius * 0.55, hub + body * 0.02, 0],
            0.004,
          ),
        ),
      ],
      rubber: [rod(radius * 0.08, body * 0.02, [0, top - body * 0.015, 0], [0, 0, 0], 6)],
    },
    ...Array.from({ length: INSERTS }, (_, index) => pocket(radius, top, insert, index)),
  )
}

export function FaceMill({ kit, diameter, length }: CutterProps) {
  const radius = (diameter / 2) * TOOL_MM
  const body = Math.max(length * 2.6, 22) * TOOL_MM
  const hub = body * 0.9
  const insert = Math.max(length, 6) * TOOL_MM
  return (
    <group position-y={-(hub + body) / 2}>
      <Assembly
        id={`face-mill:${diameter}:${length}`}
        kit={kit}
        build={() => faceMillParts(radius, body, hub, insert)}
      />
    </group>
  )
}
