"use client"

import type { MaterialKit } from "../../materials/kit"
import { Block, Rod } from "../primitives"

const FEET: readonly (readonly [number, number])[] = [
  [-0.98, -0.62],
  [0.98, -0.62],
  [-0.98, 0.62],
  [0.98, 0.62],
]

export function MillBase({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      {FEET.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <Rod radius={0.07} length={0.025} at={[0, 0.0125, 0]} material={kit.oxide} />
          <Rod radius={0.022} length={0.07} at={[0, 0.06, 0]} material={kit.ground} />
          <Rod radius={0.04} length={0.02} at={[0, 0.085, 0]} material={kit.steel} segments={6} />
        </group>
      ))}
      <Block size={[2.12, 0.1, 1.42]} at={[0, 0.14, 0]} material={kit.oxide} radius={0.004} />
      <Block size={[2.2, 0.66, 1.5]} at={[0, 0.5, 0]} material={kit.trim} radius={0.03} />
      <Block size={[2.22, 0.05, 1.52]} at={[0, 0.845, 0]} material={kit.paint} radius={0.012} />
      <Block size={[1.96, 0.05, 1.3]} at={[0, 0.895, 0.04]} material={kit.cast} />
      {[-0.36, 0.36].map((x) => (
        <group key={x}>
          <Block
            size={[0.07, 0.022, 1.22]}
            at={[x, 0.93, 0.04]}
            material={kit.ground}
            radius={0.004}
          />
          <Block
            size={[0.1, 0.012, 1.24]}
            at={[x, 0.916, 0.04]}
            material={kit.oxide}
            radius={0.002}
          />
        </group>
      ))}
      <Rod
        radius={0.016}
        length={1.2}
        at={[0, 0.935, 0.04]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.ground}
      />
      <Block
        size={[0.9, 0.3, 0.012]}
        at={[-0.55, 0.5, 0.752]}
        material={kit.paint}
        radius={0.004}
      />
      <Block size={[0.9, 0.3, 0.012]} at={[0.55, 0.5, 0.752]} material={kit.paint} radius={0.004} />
      <Rod radius={0.012} length={0.22} at={[-0.2, 0.5, 0.775]} material={kit.chrome} />
      <Rod radius={0.012} length={0.22} at={[0.2, 0.5, 0.775]} material={kit.chrome} />
      <Block
        size={[0.02, 0.34, 0.6]}
        at={[1.102, 0.52, -0.2]}
        material={kit.ribbed}
        radius={0.002}
      />
      <Block
        size={[0.02, 0.34, 0.6]}
        at={[-1.102, 0.52, -0.2]}
        material={kit.ribbed}
        radius={0.002}
      />
      <group position={[-0.72, 0.22, 0.86]}>
        <Block size={[0.62, 0.3, 0.26]} material={kit.trim} radius={0.02} />
        <Block size={[0.56, 0.02, 0.2]} at={[0, 0.151, 0]} material={kit.oxide} radius={0.002} />
        <Rod
          radius={0.01}
          length={0.3}
          at={[0, 0.02, 0.14]}
          rotation={[0, 0, Math.PI / 2]}
          material={kit.chrome}
        />
        <Rod radius={0.03} length={0.1} at={[0.2, 0.2, -0.02]} material={kit.oxide} />
        <Rod
          radius={0.012}
          length={0.5}
          at={[0.2, 0.42, -0.07]}
          rotation={[0.25, 0, 0]}
          material={kit.rubber}
        />
      </group>
      <Block
        size={[0.3, 0.06, 0.004]}
        at={[0.72, 0.72, 0.753]}
        material={kit.aluminum}
        radius={0.001}
      />
      <Block
        size={[0.3, 0.012, 0.005]}
        at={[0.72, 0.67, 0.753]}
        material={kit.lamp}
        radius={0.001}
      />
    </group>
  )
}
