"use client"

import type { ReactNode } from "react"
import type { MaterialKit } from "../materials/kit"
import { Cart } from "./cart"
import { Drill } from "./drill"
import { Inspection } from "./inspection"
import { Lathe } from "./lathe"
import type { MachineKind } from "./machine-kind"
import { MILL_TABLE_TOP, Mill } from "./mill"
import { Block } from "./primitives"

export interface MachineModelProps {
  readonly kind: MachineKind
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
  readonly stock?: ReactNode
}

export const MACHINE_HEIGHT: Record<MachineKind, number> = {
  mill: 2.6,
  mill5: 2.6,
  lathe: 2.1,
  drill: 2.0,
  inspection: 1.9,
  transport: 1.0,
}

export function MachineModel({ kind, kit, animate = true, phase = 0, stock }: MachineModelProps) {
  if (kind === "lathe") return <Lathe kit={kit} animate={animate} phase={phase} />
  if (kind === "drill") return <Drill kit={kit} animate={animate} phase={phase} />
  if (kind === "inspection") return <Inspection kit={kit} animate={animate} phase={phase} />
  if (kind === "transport") return <Cart kit={kit} animate={animate} phase={phase} />
  return (
    <Mill kit={kit} animate={animate} phase={phase} trunnion={kind === "mill5"}>
      {stock ?? (
        <Block size={[0.3, 0.1, 0.18]} at={[0, MILL_TABLE_TOP + 0.1, 0]} material={kit.aluminum} />
      )}
    </Mill>
  )
}
