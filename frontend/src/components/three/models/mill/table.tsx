"use client"

import type { ReactNode, RefObject } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../../materials/kit"
import { Assembly, type Bag, bag, place } from "../assembly"
import { bolts, circle, line, rail, screws, shifted } from "../detail"
import { box, rod, turn, type Vec3 } from "../shapes"
import { MILL_TABLE_TOP } from "./constants"
import { MillVise } from "./vise"

const DRUM = [
  [0, -0.08],
  [0.115, -0.08],
  [0.115, 0.06],
  [0.09, 0.08],
  [0, 0.08],
] as const

const TOP = MILL_TABLE_TOP

function trunnionParts(): Bag {
  return bag(
    ...[-1, 1].map((side) =>
      place(
        bag(
          {
            cast: [box([0.12, 0.26, 0.32], [0, 0.13, 0], 0.03)],
            trim: [turn(DRUM, [0.01, 0.2, 0], [0, 0, -Math.PI / 2], 48)],
            ground: [rod(0.05, 0.18, [0, 0.2, 0], [0, 0, Math.PI / 2], 32)],
          },
          bolts(shifted(circle(6, 0.07, 0, "yz"), [0.09, 0.2, 0]), 0.01, "x"),
        ),
        [side * 0.5, TOP, 0],
        [0, 0, 0],
        [side, 1, 1],
      ),
    ),
  )
}

function cradleParts(): Bag {
  return bag(
    {
      cast: [box([0.88, 0.06, 0.3], [0, 0, 0], 0.02)],
      oxide: [rod(0.14, 0.012, [0, 0.028, 0], [0, 0, 0], 48)],
      table: [rod(0.13, 0.03, [0, 0.04, 0], [0, 0, 0], 48)],
    },
    bolts(shifted(circle(8, 0.115, Math.PI / 8), [0, 0.055, 0]), 0.008, "y", "oxide"),
  )
}

export function Cradle({
  kit,
  cradle,
  children,
}: {
  readonly kit: MaterialKit
  readonly cradle: RefObject<Group | null>
  readonly children: ReactNode
}) {
  return (
    <group ref={cradle} position={[0, TOP + 0.2, 0]}>
      <Assembly id="mill-cradle" kit={kit} build={cradleParts} />
      <group position={[0, 0.055 - TOP, 0]}>{children}</group>
    </group>
  )
}

function saddleParts(): Bag {
  return bag(
    {
      cast: [box([1.0, 0.07, 0.62], [0, 0.955, 0], 0.02)],
      rubber: [-0.315, 0.315].map((z) => box([0.98, 0.02, 0.012], [0, 0.93, z], 0.004)),
      bellows: [
        ...[-0.78, 0.78].map((x) => box([0.56, 0.05, 0.5], [x, 0.955, 0], 0.006)),
        ...[-0.5, 0.5].map((z) => box([0.4, 0.045, 0.9], [0, 0.94, z], 0.006, [0, Math.PI / 2, 0])),
      ],
    },
    ...[-0.2, 0.2].map((z) => place(rail(1.0, 0.045), [0, 0.988, z])),
  )
}

const END_SCREWS = (x: number): Vec3[] => line([x, TOP - 0.036, -0.2], [x, TOP - 0.036, 0.2], 3)

function tableParts(): Bag {
  return bag(
    {
      table: [box([1.34, 0.06, 0.52], [0, TOP - 0.03, 0], 0.008)],
      cast: [-0.682, 0.682].map((x) => box([0.026, 0.075, 0.54], [x, TOP - 0.036, 0], 0.008)),
      oxide: [box([1.3, 0.02, 0.014], [0, TOP - 0.04, 0.266], 0.003)],
    },
    screws(END_SCREWS(-0.698), 0.009, "-x"),
    screws(END_SCREWS(0.698), 0.009, "x"),
  )
}

export interface MillTableProps {
  readonly kit: MaterialKit
  readonly trunnion: boolean
  readonly table: RefObject<Group | null>
  readonly saddle: RefObject<Group | null>
  readonly children: ReactNode
}

export function MillTable({ kit, trunnion, table, saddle, children }: MillTableProps) {
  return (
    <group ref={saddle}>
      <Assembly id="mill-saddle" kit={kit} build={saddleParts} />
      <group ref={table}>
        <Assembly id="mill-table" kit={kit} build={tableParts} />
        {trunnion ? (
          <Assembly id="mill-trunnion" kit={kit} build={trunnionParts} />
        ) : (
          <MillVise kit={kit} />
        )}
        {children}
      </group>
    </group>
  )
}
