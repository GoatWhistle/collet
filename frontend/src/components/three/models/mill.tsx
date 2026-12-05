"use client"

import { useFrame } from "@react-three/fiber"
import { type ReactNode, type RefObject, useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { type Axes, approach, idleAxes } from "./axes"
import { Block, Rod } from "./primitives"

export const MILL_TABLE_TOP = 1.035
export const MILL_HEAD_BASE = 1.45
export const MILL_TIP_OFFSET = 0.62

export interface MillProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly axes?: RefObject<Axes>
  readonly trunnion?: boolean
  readonly phase?: number
  readonly enclosure?: boolean
  readonly children?: ReactNode
}

function Enclosure({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Block size={[2.2, 1.6, 0.05]} at={[0, 1.65, -0.74]} material={kit.paint} />
      <Block size={[2.24, 0.07, 1.54]} at={[0, 2.47, 0]} material={kit.paint} />
      {[-1.09, 1.09].map((x) => (
        <group key={x}>
          <Block size={[0.04, 1.55, 1.4]} at={[x, 1.66, 0]} material={kit.glass} />
          <Block size={[0.06, 1.62, 0.08]} at={[x, 1.65, 0.72]} material={kit.paint} />
        </group>
      ))}
      <Block size={[0.8, 1.45, 0.025]} at={[0.62, 1.62, 0.77]} material={kit.glass} />
      <Block size={[0.06, 1.5, 0.06]} at={[0.22, 1.62, 0.78]} material={kit.graphite} />
      <Block size={[2.24, 0.1, 0.1]} at={[0, 0.9, 0.73]} material={kit.graphite} />
    </group>
  )
}

function Pendant({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position={[1.32, 1.5, 0.62]} rotation={[0, -0.55, 0]}>
      <Rod
        radius={0.025}
        length={0.5}
        at={[-0.12, -0.15, -0.1]}
        rotation={[0, 0, Math.PI / 2.4]}
        material={kit.steel}
      />
      <Block size={[0.42, 0.52, 0.07]} material={kit.graphite} />
      <Block size={[0.32, 0.22, 0.012]} at={[0, 0.08, 0.04]} material={kit.lamp} />
      <Block size={[0.32, 0.1, 0.012]} at={[0, -0.14, 0.04]} material={kit.rubber} />
    </group>
  )
}

function Beacon({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position={[0.95, 2.5, -0.6]}>
      <Rod radius={0.018} length={0.16} at={[0, 0.08, 0]} material={kit.steel} />
      <Rod radius={0.045} length={0.08} at={[0, 0.2, 0]} material={kit.warning} />
      <Rod radius={0.045} length={0.08} at={[0, 0.28, 0]} material={kit.lamp} />
      <Rod radius={0.045} length={0.02} at={[0, 0.33, 0]} material={kit.graphite} />
    </group>
  )
}

function Workholding({ kit, trunnion }: { readonly kit: MaterialKit; readonly trunnion: boolean }) {
  if (trunnion)
    return (
      <group>
        {[-0.48, 0.48].map((x) => (
          <Block
            key={x}
            size={[0.1, 0.24, 0.3]}
            at={[x, MILL_TABLE_TOP + 0.12, 0]}
            material={kit.paint}
          />
        ))}
      </group>
    )
  return (
    <group>
      <Block
        size={[0.42, 0.05, 0.24]}
        at={[0, MILL_TABLE_TOP + 0.025, 0]}
        material={kit.graphite}
      />
      {[-0.19, 0.19].map((x) => (
        <Block
          key={x}
          size={[0.04, 0.09, 0.24]}
          at={[x, MILL_TABLE_TOP + 0.09, 0]}
          material={kit.steel}
        />
      ))}
    </group>
  )
}

interface Moving {
  readonly table: RefObject<Group | null>
  readonly saddle: RefObject<Group | null>
  readonly head: RefObject<Group | null>
  readonly cradle: RefObject<Group | null>
}

function place(moving: Moving, axes: Axes, tilt: number): void {
  moving.table.current?.position.setX(axes.x)
  moving.saddle.current?.position.setZ(axes.y)
  moving.head.current?.position.setY(MILL_HEAD_BASE + axes.z)
  if (moving.cradle.current !== null) moving.cradle.current.rotation.x = tilt
}

function Cradle({
  kit,
  cradle,
  children,
}: {
  readonly kit: MaterialKit
  readonly cradle: RefObject<Group | null>
  readonly children: ReactNode
}) {
  return (
    <group ref={cradle} position={[0, MILL_TABLE_TOP + 0.2, 0]}>
      <Block size={[0.86, 0.05, 0.26]} material={kit.steel} />
      <Rod radius={0.12} length={0.03} at={[0, 0.04, 0]} material={kit.graphite} />
      <group position={[0, 0.055 - MILL_TABLE_TOP, 0]}>{children}</group>
    </group>
  )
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
    place(
      { table, saddle, head, cradle },
      state.current,
      Math.sin(clock.elapsedTime * 0.5 + phase) * 0.4,
    )
    const spinning = kit.tool.uniforms.uSpin
    if (spinning !== undefined) spinning.value = state.current.spin > 0 ? 45 : 0
  })

  const stock = trunnion ? (
    <Cradle kit={kit} cradle={cradle}>
      {children}
    </Cradle>
  ) : (
    children
  )

  return (
    <group>
      <Block size={[2.24, 0.08, 1.54]} at={[0, 0.04, 0]} material={kit.rubber} />
      <Block size={[2.2, 0.8, 1.5]} at={[0, 0.48, 0]} material={kit.paint} />
      <Block size={[1.96, 0.04, 1.3]} at={[0, 0.9, 0.04]} material={kit.graphite} />
      <Block size={[0.62, 1.55, 0.5]} at={[0, 1.65, -0.46]} material={kit.graphite} />
      {[-0.2, 0.2].map((x) => (
        <Rod key={x} radius={0.02} length={1.45} at={[x, 1.65, -0.2]} material={kit.steel} />
      ))}
      <group ref={saddle}>
        <Block size={[1.0, 0.07, 0.62]} at={[0, 0.955, 0]} material={kit.graphite} />
        <group ref={table}>
          <Block
            size={[1.34, 0.06, 0.52]}
            at={[0, MILL_TABLE_TOP - 0.03, 0]}
            material={kit.steel}
          />
          {[-0.14, 0, 0.14].map((z) => (
            <Block
              key={z}
              size={[1.34, 0.004, 0.03]}
              at={[0, MILL_TABLE_TOP + 0.001, z]}
              material={kit.rubber}
            />
          ))}
          <Workholding kit={kit} trunnion={trunnion} />
          {stock}
        </group>
      </group>
      <group ref={head} position={[0, MILL_HEAD_BASE, 0]}>
        <Block size={[0.44, 0.56, 0.5]} at={[0, 0.06, -0.12]} material={kit.paint} />
        <Rod radius={0.13} length={0.3} at={[0, 0.5, -0.12]} material={kit.graphite} />
        <Rod radius={0.075} length={0.16} at={[0, -0.3, 0]} material={kit.steel} />
        <Rod radius={0.05} length={0.09} top={0.065} at={[0, -0.42, 0]} material={kit.steel} />
        <Rod radius={0.016} length={0.16} at={[0, -0.54, 0]} material={kit.tool} />
      </group>
      {enclosure && <Enclosure kit={kit} />}
      <Pendant kit={kit} />
      <Beacon kit={kit} />
    </group>
  )
}
