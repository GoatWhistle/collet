import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import type { MaterialKit } from "@/components/three/materials/kit"
import { Block, Rod } from "@/components/three/models/primitives"
import { ContactShadow } from "@/components/three/stage/floor"
import { PartModel } from "@/components/three/part/part-model"
import { geometryOf, PART_CODES } from "./catalog"
import { director } from "./director"

export const BELT = { y: 0.74, z: 1.5, length: 10, width: 0.66, speed: 0.32 } as const
const ROLLERS = Array.from({ length: 21 }, (_, i) => -BELT.length / 2 + 0.25 + i * 0.475)
const LEGS = [-4.4, -2.2, 0, 2.2, 4.4]
const CLEATS = Array.from({ length: 20 }, (_, i) => i * 0.5)
const ITEMS = Array.from({ length: 9 }, (_, i) => ({ code: PART_CODES[i % 4]!, offset: i * 1.12, turn: (i * 1.37) % (Math.PI * 2) }))

const wrap = (value: number) => ((value % BELT.length) + BELT.length) % BELT.length - BELT.length / 2

export function Conveyor({ kit }: { readonly kit: MaterialKit }) {
  const travel = useRef(0)
  const items = useRef<(Group | null)[]>([])
  const cleats = useRef<(Group | null)[]>([])
  const rollers = useRef<(Group | null)[]>([])

  const root = useRef<Group>(null)

  useFrame((_, delta) => {
    const belt = director.now.values.belt
    if (root.current) {
      root.current.visible = director.state !== "health" && belt > 0.004
      root.current.position.x = (1 - belt) * 9
    }
    travel.current += delta * BELT.speed * director.now.values.belt
    const t = travel.current
    ITEMS.forEach((item, i) => {
      const node = items.current[i]
      if (node) node.position.x = wrap(item.offset + t)
    })
    CLEATS.forEach((offset, i) => {
      const node = cleats.current[i]
      if (node) node.position.x = wrap(offset + t)
    })
    for (const node of rollers.current) if (node) node.rotation.z = -t / 0.035
  })

  return (
    <group ref={root} position={[0, 0, BELT.z]}>
      <ContactShadow size={[BELT.length, BELT.width + 0.1]} soft={0.5} strength={0.7} />
      <Block size={[BELT.length, 0.03, BELT.width]} at={[0, BELT.y, 0]} material={kit.rubber} radius={0.008} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Block size={[BELT.length, 0.1, 0.04]} at={[0, BELT.y - 0.02, side * (BELT.width / 2 + 0.03)]} material={kit.paint} radius={0.01} />
          <Block size={[BELT.length, 0.014, 0.05]} at={[0, BELT.y + 0.036, side * (BELT.width / 2 + 0.03)]} material={kit.trim} radius={0.004} />
          {LEGS.map((x) => (
            <Block key={x} size={[0.06, BELT.y - 0.07, 0.06]} at={[x, (BELT.y - 0.07) / 2, side * (BELT.width / 2 - 0.02)]} material={kit.graphite} radius={0.01} />
          ))}
        </group>
      ))}
      {LEGS.map((x) => (
        <Block key={x} size={[0.05, 0.05, BELT.width]} at={[x, 0.18, 0]} material={kit.graphite} radius={0.008} />
      ))}
      {ROLLERS.map((x, i) => (
        <group key={x} position={[x, BELT.y - 0.045, 0]} ref={(node) => { rollers.current[i] = node }}>
          <Rod radius={0.03} length={BELT.width - 0.04} rotation={[Math.PI / 2, 0, 0]} material={kit.steel} segments={20} />
        </group>
      ))}
      {CLEATS.map((offset, i) => (
        <group key={offset} position={[offset, BELT.y + 0.019, 0]} ref={(node) => { cleats.current[i] = node }}>
          <Block size={[0.018, 0.012, BELT.width - 0.06]} material={kit.ribbed} radius={0.003} />
        </group>
      ))}
      {ITEMS.map((item, i) => (
        <group key={i} position={[item.offset, BELT.y + 0.016, 0]} ref={(node) => { items.current[i] = node }}>
          <group rotation-y={item.turn}>
            <PartModel geometry={geometryOf(item.code)} kit={kit} size={0.56} />
          </group>
        </group>
      ))}
    </group>
  )
}
