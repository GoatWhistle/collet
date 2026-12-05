"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../materials/kit"
import { ContactShadow } from "../stage/floor"
import { approach } from "./axes"
import { Console, StackLight } from "./mill"
import { Block, Rod } from "./primitives"

export interface LatheProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const SPINDLE_Y = 1.45
const ALONG: readonly [number, number, number] = [0, 0, Math.PI / 2]
const STATIONS = [0, 1, 2, 3, 4, 5, 6, 7]

function Chuck({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Rod radius={0.21} length={0.14} rotation={ALONG} material={kit.ground} segments={48} />
      <Rod
        radius={0.215}
        length={0.02}
        at={[-0.06, 0, 0]}
        rotation={ALONG}
        material={kit.oxide}
        segments={48}
      />
      <Rod radius={0.09} length={0.15} rotation={ALONG} material={kit.oxide} />
      {[0, 1, 2].map((jaw) => (
        <group key={jaw} rotation={[(jaw * Math.PI * 2) / 3, 0, 0]}>
          <Block
            size={[0.1, 0.11, 0.06]}
            at={[0.1, 0.125, 0]}
            material={kit.oxide}
            radius={0.006}
          />
          <Block
            size={[0.06, 0.05, 0.05]}
            at={[0.14, 0.085, 0]}
            material={kit.ground}
            radius={0.004}
          />
        </group>
      ))}
      <Rod radius={0.07} length={0.6} at={[0.42, 0, 0]} rotation={ALONG} material={kit.ground} />
      <Rod radius={0.052} length={0.2} at={[0.82, 0, 0]} rotation={ALONG} material={kit.ground} />
    </group>
  )
}

function Turret({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Block size={[0.34, 0.14, 0.34]} at={[0, -0.13, 0.04]} material={kit.cast} radius={0.015} />
      <Block
        size={[0.5, 0.03, 0.3]}
        at={[0.32, -0.19, 0.04]}
        material={kit.bellows}
        radius={0.004}
      />
      <Rod
        radius={0.17}
        length={0.12}
        rotation={[Math.PI / 2, 0, 0]}
        segments={8}
        material={kit.ground}
      />
      <Rod radius={0.07} length={0.14} rotation={[Math.PI / 2, 0, 0]} material={kit.oxide} />
      {STATIONS.map((station) => (
        <group key={station} rotation={[0, 0, (station * Math.PI) / 4]}>
          <Block
            size={[0.045, 0.05, 0.1]}
            at={[0, 0.15, -0.085]}
            material={kit.oxide}
            radius={0.004}
          />
          <Block
            size={[0.02, 0.02, 0.05]}
            at={[0, 0.15, -0.155]}
            material={kit.coated}
            radius={0.002}
          />
        </group>
      ))}
    </group>
  )
}

function Shell({ kit }: { readonly kit: MaterialKit }) {
  return (
    <group>
      <Block size={[2.6, 0.07, 1.4]} at={[0, 2.06, 0]} material={kit.paint} radius={0.025} />
      <Block size={[2.55, 1.02, 0.05]} at={[0, 1.54, -0.66]} material={kit.paint} radius={0.01} />
      <Block size={[0.05, 1.02, 1.32]} at={[1.26, 1.54, 0]} material={kit.paint} radius={0.01} />
      <Block
        size={[0.66, 0.98, 0.04]}
        at={[-0.93, 1.54, 0.68]}
        material={kit.paint}
        radius={0.01}
      />
      <Block size={[2.56, 0.12, 0.06]} at={[0, 1.98, 0.685]} material={kit.trim} radius={0.014} />
      <Block
        size={[0.6, 0.012, 0.006]}
        at={[-0.7, 1.98, 0.717]}
        material={kit.lamp}
        radius={0.001}
      />
      <group position={[0.3, 1.5, 0.7]}>
        <Block size={[1.16, 0.8, 0.014]} material={kit.glass} radius={0} />
        {[-0.4, 0.4].map((y) => (
          <Block
            key={y}
            size={[1.24, 0.05, 0.035]}
            at={[0, y * 1.06, 0]}
            material={kit.paint}
            radius={0.008}
          />
        ))}
        {[-0.6, 0.6].map((x) => (
          <Block
            key={x}
            size={[0.05, 0.9, 0.035]}
            at={[x, 0, 0]}
            material={kit.paint}
            radius={0.008}
          />
        ))}
        <Rod radius={0.011} length={0.4} at={[-0.6, 0, 0.045]} material={kit.chrome} />
      </group>
      <Block size={[1.4, 0.014, 0.05]} at={[0.2, 2.01, 0.2]} material={kit.light} radius={0.004} />
    </group>
  )
}

export function Lathe({ kit, animate = true, phase = 0 }: LatheProps) {
  const chuck = useRef<Group>(null)
  const turret = useRef<Group>(null)
  const carriage = useRef(0)

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + phase
    if (chuck.current !== null && animate) chuck.current.rotation.x += delta * 9
    const goal = animate ? 0.15 + (Math.sin(t * 0.45) * 0.5 + 0.5) * 0.7 : 0.4
    carriage.current = approach(carriage.current, goal, delta, 3)
    if (turret.current !== null) {
      turret.current.position.x = carriage.current
      turret.current.position.z = 0.3 - (animate ? Math.max(0, Math.sin(t * 1.3)) * 0.06 : 0)
    }
  })

  return (
    <group>
      <ContactShadow size={[2.7, 1.5]} soft={0.7} />
      <Block size={[2.5, 0.1, 1.3]} at={[0, 0.07, 0]} material={kit.oxide} radius={0.004} />
      <Block size={[2.55, 0.9, 1.35]} at={[0, 0.57, 0]} material={kit.trim} radius={0.03} />
      <Block
        size={[1.0, 0.36, 0.012]}
        at={[-0.6, 0.55, 0.678]}
        material={kit.paint}
        radius={0.004}
      />
      <Block
        size={[1.0, 0.36, 0.012]}
        at={[0.6, 0.55, 0.678]}
        material={kit.paint}
        radius={0.004}
      />
      <Block size={[0.02, 0.4, 0.6]} at={[-1.277, 0.6, 0]} material={kit.ribbed} radius={0.002} />
      <Block
        size={[2.2, 0.14, 0.62]}
        at={[0.1, 1.08, -0.1]}
        rotation={[0.35, 0, 0]}
        material={kit.cast}
        radius={0.01}
      />
      {[-0.16, 0.16].map((z) => (
        <Block
          key={z}
          size={[1.9, 0.02, 0.05]}
          at={[0.2, 1.16 - z * 0.37, -0.1 + z]}
          rotation={[0.35, 0, 0]}
          material={kit.ground}
          radius={0.004}
        />
      ))}
      <Block size={[0.64, 0.92, 0.9]} at={[-0.95, 1.46, -0.1]} material={kit.paint} radius={0.03} />
      <Rod
        radius={0.16}
        length={0.06}
        at={[-0.615, SPINDLE_Y, 0]}
        rotation={ALONG}
        material={kit.oxide}
        segments={48}
      />
      <group ref={chuck} position={[-0.52, SPINDLE_Y, 0]}>
        <Chuck kit={kit} />
      </group>
      <Block size={[0.3, 0.42, 0.44]} at={[1.0, 1.36, -0.1]} material={kit.paint} radius={0.03} />
      <Rod
        radius={0.05}
        length={0.22}
        at={[0.76, SPINDLE_Y, 0]}
        rotation={ALONG}
        material={kit.ground}
      />
      <Rod
        radius={0.045}
        top={0.004}
        length={0.1}
        at={[0.6, SPINDLE_Y, 0]}
        rotation={ALONG}
        material={kit.ground}
      />
      <group ref={turret} position={[0.4, SPINDLE_Y - 0.05, 0.3]}>
        <Turret kit={kit} />
      </group>
      <Shell kit={kit} />
      <group position={[1.56, 0.4, 0.2]} rotation={[0, 0, 0.5]}>
        <Block size={[0.9, 0.16, 0.36]} material={kit.trim} radius={0.02} />
        <Block size={[0.86, 0.012, 0.3]} at={[0, 0.086, 0]} material={kit.bellows} radius={0.002} />
      </group>
      <group position={[1.44, 1.5, 0.58]} rotation={[0, -0.6, 0]}>
        <Console kit={kit} />
      </group>
      <group position={[-1.1, 2.09, -0.5]}>
        <StackLight kit={kit} />
      </group>
    </group>
  )
}
