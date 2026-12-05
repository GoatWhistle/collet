"use client"

import type { MaterialKit } from "../../materials/kit"
import { Block, Rod } from "../primitives"

function Door({
  kit,
  x,
  z,
  width,
}: {
  readonly kit: MaterialKit
  readonly x: number
  readonly z: number
  readonly width: number
}) {
  const height = 1.44
  const bar = 0.05
  return (
    <group position={[x, 1.66, z]}>
      <Block size={[width - bar, height - bar, 0.014]} material={kit.glass} radius={0} />
      {[-1, 1].map((side) => (
        <Block
          key={`v${side}`}
          size={[bar, height, 0.035]}
          at={[(side * (width - bar)) / 2, 0, 0]}
          material={kit.paint}
          radius={0.008}
        />
      ))}
      {[-1, 1].map((side) => (
        <Block
          key={`h${side}`}
          size={[width, bar, 0.035]}
          at={[0, (side * (height - bar)) / 2, 0]}
          material={kit.paint}
          radius={0.008}
        />
      ))}
      <Rod radius={0.011} length={0.42} at={[-(width - bar) / 2, 0, 0.045]} material={kit.chrome} />
      {[-0.19, 0.19].map((y) => (
        <Rod
          key={y}
          radius={0.008}
          length={0.03}
          at={[-(width - bar) / 2, y, 0.03]}
          rotation={[Math.PI / 2, 0, 0]}
          material={kit.oxide}
        />
      ))}
    </group>
  )
}

function Side({ kit, x }: { readonly kit: MaterialKit; readonly x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <Block size={[0.03, 0.3, 1.4]} at={[0, 1.02, 0]} material={kit.paint} radius={0.006} />
      <Block size={[0.03, 0.2, 1.4]} at={[0, 2.34, 0]} material={kit.paint} radius={0.006} />
      <Block size={[0.014, 1.08, 1.36]} at={[0, 1.7, 0]} material={kit.glass} radius={0} />
      <Block size={[0.04, 1.1, 0.05]} at={[0, 1.7, 0.02]} material={kit.paint} radius={0.008} />
    </group>
  )
}

export function MillEnclosure({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Block size={[2.2, 1.62, 0.05]} at={[0, 1.66, -0.74]} material={kit.paint} radius={0.01} />
      <Block size={[2.26, 0.08, 1.56]} at={[0, 2.48, 0]} material={kit.paint} radius={0.025} />
      <Block size={[1.5, 0.03, 0.9]} at={[0, 2.53, -0.1]} material={kit.trim} radius={0.01} />
      {[-1.085, 1.085].flatMap((x) =>
        [-0.725, 0.725].map((z) => (
          <Block
            key={`${x}${z}`}
            size={[0.075, 1.62, 0.075]}
            at={[x, 1.66, z]}
            material={kit.paint}
            radius={0.014}
          />
        )),
      )}
      <Side kit={kit} x={-1.095} />
      <Side kit={kit} x={1.095} />
      <Block size={[2.24, 0.16, 0.06]} at={[0, 2.37, 0.745]} material={kit.trim} radius={0.014} />
      <Block
        size={[0.7, 0.014, 0.006]}
        at={[-0.6, 2.37, 0.777]}
        material={kit.lamp}
        radius={0.001}
      />
      <Block
        size={[0.26, 0.05, 0.004]}
        at={[0.82, 2.37, 0.777]}
        material={kit.aluminum}
        radius={0.001}
      />
      <Block size={[2.24, 0.1, 0.1]} at={[0, 0.9, 0.735]} material={kit.trim} radius={0.014} />
      <Block size={[2.1, 0.012, 0.03]} at={[0, 0.956, 0.76]} material={kit.ground} radius={0.002} />
      <Block size={[1.3, 0.016, 0.06]} at={[0, 2.425, 0.3]} material={kit.light} radius={0.004} />
      <Door kit={kit} x={0.56} z={0.762} width={0.98} />
      <Door kit={kit} x={0.42} z={0.8} width={0.98} />
    </group>
  )
}
