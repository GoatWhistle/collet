"use client"

import { useFrame } from "@react-three/fiber"
import { type ReactNode, type RefObject, useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../../materials/kit"
import { ContactShadow } from "../../stage/floor"
import { type Axes, approach, idleAxes } from "../axes"
import { MillBase } from "./base"
import { MillColumn } from "./column"
import { MILL_HEAD_BASE } from "./constants"
import { MillEnclosure } from "./enclosure"
import { MillHead } from "./head"
import { MillPendant, StackLight } from "./pendant"
import { Cradle, MillTable } from "./table"

export interface MillProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly axes?: RefObject<Axes>
  readonly trunnion?: boolean
  readonly phase?: number
  readonly enclosure?: boolean
  readonly children?: ReactNode
}

function follow(state: Axes, goal: Axes, delta: number, rate: number): void {
  state.x = approach(state.x, goal.x, delta, rate)
  state.y = approach(state.y, goal.y, delta, rate)
  state.z = approach(state.z, goal.z, delta, rate)
  state.spin = goal.spin
}

export function Mill({
  kit,
  animate = true,
  axes,
  trunnion = false,
  phase = 0,
  enclosure = true,
  children,
}: MillProps) {
  const table = useRef<Group>(null)
  const saddle = useRef<Group>(null)
  const head = useRef<Group>(null)
  const cradle = useRef<Group>(null)
  const state = useRef<Axes>({ x: 0, y: 0, z: 0.2, spin: 0 })

  useFrame(({ clock }, delta) => {
    const goal = axes?.current ?? (animate ? idleAxes(clock.elapsedTime, phase) : state.current)
    follow(state.current, goal, delta, axes === undefined ? 4 : 30)
    table.current?.position.setX(state.current.x)
    saddle.current?.position.setZ(state.current.y)
    head.current?.position.setY(MILL_HEAD_BASE + state.current.z)
    if (cradle.current !== null)
      cradle.current.rotation.x = Math.sin(clock.elapsedTime * 0.5 + phase) * 0.4
    const spinning = kit.tool.uniforms.uSpin
    if (spinning !== undefined) spinning.value = state.current.spin > 0 ? 45 : 0
  })

  return (
    <group>
      <ContactShadow size={[2.3, 1.6]} soft={0.7} />
      <MillBase kit={kit} />
      <MillColumn kit={kit} />
      <MillTable kit={kit} trunnion={trunnion} table={table} saddle={saddle}>
        {trunnion ? (
          <Cradle kit={kit} cradle={cradle}>
            {children}
          </Cradle>
        ) : (
          children
        )}
      </MillTable>
      <MillHead kit={kit} head={head} />
      {enclosure && <MillEnclosure kit={kit} />}
      <MillPendant kit={kit} />
      {enclosure && (
        <group position={[0.95, 2.52, -0.6]}>
          <StackLight kit={kit} />
        </group>
      )}
    </group>
  )
}
