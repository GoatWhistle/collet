"use client"

import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "../../materials/kit"
import { ContactShadow } from "../../stage/floor"
import { Assembly } from "../assembly"
import { approach } from "../axes"
import { Console, StackLight } from "../mill"
import { conveyorParts, frameParts } from "./frame"
import { shellParts } from "./shell"
import { chuckParts, tailParts, turretParts } from "./spindle"

export interface LatheProps {
  readonly kit: MaterialKit
  readonly animate?: boolean
  readonly phase?: number
}

const SPINDLE_Y = 1.45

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
      <Assembly id="lathe-frame" kit={kit} build={frameParts} />
      <Assembly id="lathe-tail" kit={kit} build={tailParts} />
      <group ref={chuck} position={[-0.52, SPINDLE_Y, 0]}>
        <Assembly id="lathe-chuck" kit={kit} build={chuckParts} />
      </group>
      <group ref={turret} position={[0.4, SPINDLE_Y - 0.05, 0.3]}>
        <Assembly id="lathe-turret" kit={kit} build={turretParts} />
      </group>
      <Assembly id="lathe-shell" kit={kit} build={shellParts} />
      <Assembly id="lathe-conveyor" kit={kit} build={conveyorParts} />
      <group position={[1.44, 1.5, 0.58]} rotation={[0, -0.6, 0]}>
        <Console kit={kit} />
      </group>
      <group position={[-1.1, 2.09, -0.5]}>
        <StackLight kit={kit} />
      </group>
    </group>
  )
}
