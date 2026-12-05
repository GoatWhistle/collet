"use client"

import type { ReactNode, RefObject } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../../materials/kit"
import { Block, Rod } from "../primitives"
import { MILL_TABLE_TOP, VISE_OPENING } from "./constants"

const JAW = 0.05
const VISE_DEPTH = 0.3

function Vise({ kit }: { readonly kit: MaterialKit }) {
  const reach = VISE_OPENING / 2 + JAW / 2
  return (
    <group position={[0, MILL_TABLE_TOP, 0]}>
      <Block
        size={[0.78, 0.05, VISE_DEPTH]}
        at={[0.06, 0.025, 0]}
        material={kit.cast}
        radius={0.01}
      />
      {[-0.1, 0.1].map((z) => (
        <Block
          key={z}
          size={[VISE_OPENING, 0.022, 0.014]}
          at={[0, 0.039, z]}
          material={kit.ground}
          radius={0.002}
        />
      ))}
      <Block
        size={[JAW, 0.13, VISE_DEPTH]}
        at={[-reach, 0.085, 0]}
        material={kit.cast}
        radius={0.008}
      />
      <Block
        size={[0.012, 0.075, VISE_DEPTH - 0.02]}
        at={[-reach + JAW / 2 + 0.004, 0.1, 0]}
        material={kit.ground}
        radius={0.002}
      />
      <Block
        size={[JAW * 1.5, 0.12, VISE_DEPTH]}
        at={[reach + 0.012, 0.08, 0]}
        material={kit.cast}
        radius={0.008}
      />
      <Block
        size={[0.012, 0.075, VISE_DEPTH - 0.02]}
        at={[reach - JAW / 2 - 0.004, 0.1, 0]}
        material={kit.ground}
        radius={0.002}
      />
      <Block size={[0.07, 0.09, 0.12]} at={[0.42, 0.07, 0]} material={kit.cast} radius={0.008} />
      <Rod
        radius={0.014}
        length={0.2}
        at={[0.36, 0.07, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={kit.ground}
      />
      <Rod
        radius={0.02}
        length={0.05}
        at={[0.475, 0.07, 0]}
        rotation={[0, 0, Math.PI / 2]}
        material={kit.oxide}
        segments={6}
      />
      {[-0.2, 0.2].map((x) => (
        <Rod
          key={x}
          radius={0.016}
          length={0.014}
          at={[x + 0.06, 0.057, 0.12]}
          material={kit.oxide}
          segments={6}
        />
      ))}
    </group>
  )
}

function Trunnion({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      {[-0.5, 0.5].map((x) => (
        <group key={x} position={[x, MILL_TABLE_TOP, 0]}>
          <Block size={[0.12, 0.26, 0.32]} at={[0, 0.13, 0]} material={kit.cast} radius={0.02} />
          <Rod
            radius={0.11}
            length={0.14}
            at={[0, 0.2, 0]}
            rotation={[0, 0, Math.PI / 2]}
            material={kit.trim}
          />
          <Rod
            radius={0.05}
            length={0.16}
            at={[0, 0.2, 0]}
            rotation={[0, 0, Math.PI / 2]}
            material={kit.ground}
          />
        </group>
      ))}
    </group>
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
    <group ref={cradle} position={[0, MILL_TABLE_TOP + 0.2, 0]}>
      <Block size={[0.88, 0.06, 0.3]} material={kit.cast} radius={0.015} />
      <Rod radius={0.13} length={0.03} at={[0, 0.04, 0]} material={kit.table} segments={48} />
      <Rod radius={0.14} length={0.012} at={[0, 0.028, 0]} material={kit.oxide} segments={48} />
      <group position={[0, 0.055 - MILL_TABLE_TOP, 0]}>{children}</group>
    </group>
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
      <Block size={[1.0, 0.07, 0.62]} at={[0, 0.955, 0]} material={kit.cast} radius={0.012} />
      {[-0.2, 0.2].map((z) => (
        <Block
          key={z}
          size={[1.0, 0.018, 0.045]}
          at={[0, 0.992, z]}
          material={kit.ground}
          radius={0.003}
        />
      ))}
      {[-0.78, 0.78].map((x) => (
        <Block
          key={x}
          size={[0.56, 0.05, 0.5]}
          at={[x, 0.955, 0]}
          material={kit.bellows}
          radius={0.004}
        />
      ))}
      {[-0.5, 0.5].map((z) => (
        <Block
          key={z}
          size={[0.4, 0.045, 0.9]}
          at={[0, 0.94, z]}
          rotation={[0, Math.PI / 2, 0]}
          material={kit.bellows}
          radius={0.004}
        />
      ))}
      <group ref={table}>
        <Block
          size={[1.34, 0.06, 0.52]}
          at={[0, MILL_TABLE_TOP - 0.03, 0]}
          material={kit.table}
          radius={0.006}
        />
        {[-0.682, 0.682].map((x) => (
          <Block
            key={x}
            size={[0.026, 0.075, 0.54]}
            at={[x, MILL_TABLE_TOP - 0.036, 0]}
            material={kit.cast}
            radius={0.006}
          />
        ))}
        <Block
          size={[1.3, 0.02, 0.012]}
          at={[0, MILL_TABLE_TOP - 0.04, 0.266]}
          material={kit.oxide}
          radius={0.002}
        />
        {trunnion ? <Trunnion kit={kit} /> : <Vise kit={kit} />}
        {children}
      </group>
    </group>
  )
}
