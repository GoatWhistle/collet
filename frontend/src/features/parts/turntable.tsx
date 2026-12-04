"use client"

import { useFrame } from "@react-three/fiber"
import { type ReactNode, useRef } from "react"
import type { Group } from "three"

export interface TurntableProps {
  readonly children: ReactNode
  readonly speed: number
  readonly delay?: number
}

export function Turntable({ children, speed, delay = 0 }: TurntableProps) {
  const group = useRef<Group>(null)
  const life = useRef(-delay)
  const rate = useRef(speed)
  useFrame((_, delta) => {
    const node = group.current
    if (node === null) return
    const step = Math.min(delta, 0.05)
    life.current = Math.min(1, life.current + step * 1.6)
    const grown = Math.max(0, life.current)
    const k = 1 - (1 - grown) ** 3
    rate.current += (speed - rate.current) * (1 - Math.exp(-4 * step))
    node.scale.setScalar(0.001 + k)
    node.position.y = (1 - k) * -0.5
    node.rotation.y += step * rate.current + (1 - k) * step * 3
  })
  return <group ref={group}>{children}</group>
}
