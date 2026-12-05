"use client"

import type { MaterialKit } from "../../materials/kit"
import { Block, Rod, Screen } from "../primitives"

const KEYS: readonly (readonly [number, number])[] = [
  [-0.12, -0.1],
  [-0.06, -0.1],
  [0, -0.1],
  [-0.12, -0.155],
  [-0.06, -0.155],
  [0, -0.155],
]

export function Console({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Block size={[0.44, 0.56, 0.08]} material={kit.graphite} radius={0.02} />
      <Block size={[0.36, 0.25, 0.006]} at={[0, 0.11, 0.041]} material={kit.oxide} radius={0.004} />
      <Screen size={[0.33, 0.22]} at={[0, 0.11, 0.046]} material={kit.screen} />
      <Block size={[0.38, 0.2, 0.006]} at={[0, -0.14, 0.041]} material={kit.oxide} radius={0.004} />
      {KEYS.map(([x, y]) => (
        <Block
          key={`${x}${y}`}
          size={[0.04, 0.035, 0.012]}
          at={[x, y, 0.048]}
          material={kit.rubber}
          radius={0.004}
        />
      ))}
      <Rod
        radius={0.03}
        length={0.02}
        at={[0.09, -0.1, 0.052]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.knurl}
      />
      <Rod
        radius={0.014}
        length={0.014}
        at={[0.06, -0.19, 0.05]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.go}
      />
      <Rod
        radius={0.014}
        length={0.014}
        at={[0.1, -0.19, 0.05]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.warning}
      />
      <Rod
        radius={0.034}
        length={0.008}
        at={[0.155, -0.14, 0.046]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.warning}
      />
      <Rod
        radius={0.024}
        top={0.028}
        length={0.03}
        at={[0.155, -0.14, 0.064]}
        rotation={[Math.PI / 2, 0, 0]}
        material={kit.stop}
      />
    </group>
  )
}

export function MillPendant({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position={[1.34, 1.5, 0.64]} rotation={[0, -0.55, 0]}>
      <Rod
        radius={0.028}
        length={0.52}
        at={[-0.14, -0.13, -0.12]}
        rotation={[0, 0, Math.PI / 2.4]}
        material={kit.paint}
      />
      <Rod radius={0.04} length={0.07} at={[0.08, -0.07, -0.07]} material={kit.oxide} />
      <Console kit={kit} />
    </group>
  )
}

export function StackLight({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Rod radius={0.02} length={0.16} at={[0, 0.08, 0]} material={kit.chrome} />
      <Rod radius={0.05} length={0.02} at={[0, 0.17, 0]} material={kit.oxide} />
      <Rod radius={0.044} length={0.07} at={[0, 0.215, 0]} material={kit.stop} />
      <Rod radius={0.044} length={0.07} at={[0, 0.29, 0]} material={kit.warning} />
      <Rod radius={0.044} length={0.07} at={[0, 0.365, 0]} material={kit.go} />
      <Rod radius={0.048} top={0.03} length={0.025} at={[0, 0.413, 0]} material={kit.oxide} />
    </group>
  )
}
