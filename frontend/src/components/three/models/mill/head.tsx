"use client"

import type { RefObject } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../../materials/kit"
import { Block, Rod } from "../primitives"
import { MILL_HEAD_BASE } from "./constants"

export function MillColumn({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Block size={[0.66, 1.58, 0.5]} at={[0, 1.66, -0.46]} material={kit.trim} radius={0.03} />
      <Block size={[0.5, 1.5, 0.02]} at={[0, 1.66, -0.202]} material={kit.ribbed} radius={0.002} />
      {[-0.2, 0.2].map((x) => (
        <group key={x}>
          <Block
            size={[0.05, 1.5, 0.026]}
            at={[x, 1.66, -0.19]}
            material={kit.ground}
            radius={0.004}
          />
          <Block
            size={[0.075, 1.52, 0.012]}
            at={[x, 1.66, -0.203]}
            material={kit.oxide}
            radius={0.002}
          />
        </group>
      ))}
      <Block
        size={[0.07, 1.0, 0.1]}
        at={[0.37, 1.95, -0.34]}
        material={kit.ribbed}
        radius={0.004}
      />
      <Block
        size={[0.09, 0.05, 0.12]}
        at={[0.37, 2.46, -0.34]}
        material={kit.oxide}
        radius={0.01}
      />
      <Rod radius={0.12} length={0.24} at={[0, 2.57, -0.46]} material={kit.ribbed} />
      <Rod radius={0.1} length={0.03} at={[0, 2.7, -0.46]} material={kit.oxide} />
      <Block size={[0.14, 0.1, 0.12]} at={[0.16, 2.52, -0.46]} material={kit.oxide} radius={0.01} />
    </group>
  )
}

function Holder({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Rod radius={0.086} length={0.15} at={[0, -0.275, 0]} material={kit.ground} />
      <Rod radius={0.098} length={0.03} at={[0, -0.345, 0]} material={kit.oxide} segments={48} />
      <Rod radius={0.102} length={0.006} at={[0, -0.327, 0]} material={kit.light} segments={48} />
      {[-0.07, 0.07].map((x) => (
        <Block
          key={x}
          size={[0.03, 0.022, 0.03]}
          at={[x, -0.37, 0]}
          material={kit.ground}
          radius={0.003}
        />
      ))}
      <Rod radius={0.064} length={0.016} at={[0, -0.372, 0]} material={kit.oxide} segments={48} />
      <Rod radius={0.054} length={0.01} at={[0, -0.385, 0]} material={kit.ground} segments={48} />
      <Rod radius={0.064} length={0.014} at={[0, -0.397, 0]} material={kit.oxide} segments={48} />
      <Rod radius={0.046} top={0.05} length={0.05} at={[0, -0.429, 0]} material={kit.ground} />
      <Rod radius={0.034} top={0.04} length={0.036} at={[0, -0.472, 0]} material={kit.knurl} />
      <Rod radius={0.02} top={0.03} length={0.012} at={[0, -0.496, 0]} material={kit.oxide} />
      <Rod radius={0.016} length={0.13} at={[0, -0.555, 0]} material={kit.tool} />
    </group>
  )
}

function Coolant({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.15, -0.3, 0.06]} rotation={[0.2, 0, side * 0.62]}>
          <Block size={[0.04, 0.04, 0.04]} at={[0, 0.07, 0]} material={kit.oxide} radius={0.006} />
          <Rod
            radius={0.011}
            length={0.16}
            at={[0, -0.02, 0]}
            material={kit.ribbed}
            segments={12}
          />
          <Rod
            radius={0.006}
            top={0.011}
            length={0.04}
            at={[0, -0.12, 0]}
            material={kit.brass}
            segments={12}
          />
        </group>
      ))}
    </group>
  )
}

export function MillHead({
  kit,
  head,
}: {
  readonly kit: MaterialKit
  readonly head: RefObject<Group | null>
}) {
  return (
    <group ref={head} position={[0, MILL_HEAD_BASE, 0]}>
      <Block size={[0.5, 0.2, 0.16]} at={[0, 0.06, -0.16]} material={kit.cast} radius={0.01} />
      <Block size={[0.44, 0.58, 0.46]} at={[0, 0.07, 0.08]} material={kit.paint} radius={0.035} />
      <Block size={[0.34, 0.26, 0.012]} at={[0, 0.16, 0.312]} material={kit.trim} radius={0.004} />
      <Block
        size={[0.14, 0.04, 0.004]}
        at={[-0.07, 0.24, 0.32]}
        material={kit.aluminum}
        radius={0.001}
      />
      <Block size={[0.22, 0.01, 0.005]} at={[0, 0.07, 0.32]} material={kit.lamp} radius={0.001} />
      <Block size={[0.3, 0.1, 0.012]} at={[0, -0.12, 0.312]} material={kit.ribbed} radius={0.002} />
      <Rod radius={0.14} length={0.3} at={[0, 0.5, 0.06]} material={kit.ribbed} />
      <Rod radius={0.12} length={0.03} at={[0, 0.665, 0.06]} material={kit.oxide} />
      <Block size={[0.1, 0.12, 0.1]} at={[0.14, 0.5, 0.2]} material={kit.oxide} radius={0.01} />
      <Rod radius={0.11} length={0.06} at={[0, -0.21, 0]} top={0.14} material={kit.paint} />
      <Holder kit={kit} />
      <Coolant kit={kit} />
    </group>
  )
}
