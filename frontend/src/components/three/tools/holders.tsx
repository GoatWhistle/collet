"use client"

import type { MaterialKit } from "../materials/kit"
import { Rod } from "../models/primitives"

function Base({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Rod radius={0.2} length={0.12} at={[0, 0.06, 0]} material={kit.oxide} />
      <Rod
        radius={0.4}
        length={0.85}
        top={0.24}
        at={[0, 0.545, 0]}
        material={kit.ground}
        segments={64}
      />
      <Rod radius={0.62} length={0.12} at={[0, 1.03, 0]} material={kit.oxide} segments={64} />
      <Rod radius={0.5} length={0.08} at={[0, 1.13, 0]} material={kit.ground} segments={64} />
      <Rod radius={0.62} length={0.12} at={[0, 1.23, 0]} material={kit.oxide} segments={64} />
    </group>
  )
}

export function ColletHolder({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position-y={-1.2}>
      <Base kit={kit} />
      <Rod
        radius={0.32}
        length={0.5}
        top={0.42}
        at={[0, 1.54, 0]}
        material={kit.ground}
        segments={64}
      />
      <Rod radius={0.42} length={0.38} at={[0, 1.98, 0]} material={kit.knurl} segments={64} />
      <Rod radius={0.43} length={0.04} at={[0, 1.79, 0]} material={kit.oxide} segments={64} />
      <Rod radius={0.2} length={0.06} at={[0, 2.18, 0]} material={kit.graphite} />
      <Rod radius={0.1} length={0.32} at={[0, 2.34, 0]} material={kit.coated} />
    </group>
  )
}

export function Arbor({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group position-y={-1.1}>
      <Base kit={kit} />
      <Rod radius={0.36} length={0.42} at={[0, 1.5, 0]} material={kit.ground} segments={64} />
      <Rod radius={0.16} length={0.34} at={[0, 1.88, 0]} material={kit.aluminum} />
      {[0, Math.PI].map((angle) => (
        <mesh
          key={angle}
          position={[Math.cos(angle) * 0.27, 1.76, Math.sin(angle) * 0.27]}
          material={kit.graphite}
        >
          <boxGeometry args={[0.1, 0.1, 0.12]} />
        </mesh>
      ))}
      <Rod radius={0.2} length={0.05} at={[0, 2.06, 0]} material={kit.graphite} />
    </group>
  )
}
