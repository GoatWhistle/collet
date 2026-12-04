"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { type Axes, Mill, useKit } from "@/components/three"
import { Chips, type Emitter } from "./chips"
import { Machining, SCALE, STOCK_BASE } from "./machining"
import { GRID, Stock } from "./stock"

export function CncScene() {
  const kit = useKit(0, 0)
  const stock = useMemo(() => new Stock(SCALE), [])
  const machining = useMemo(() => new Machining(stock), [stock])
  const axes = useRef<Axes>(machining.axes)
  const emitter = useRef<Emitter>(machining.emitter)

  useEffect(() => () => stock.dispose(), [stock])

  useFrame((_, delta) => {
    machining.update(Math.min(delta, 0.05))
    const uniforms = stock.material.uniforms
    if (uniforms.uHeat !== undefined) uniforms.uHeat.value = machining.heat
    uniforms.uTool?.value.set(0, machining.tipY, 0)
  })

  return (
    <group>
      <Mill kit={kit} axes={axes} enclosure={false}>
        <mesh material={stock.material} position={[0, STOCK_BASE, 0]} frustumCulled={false}>
          <planeGeometry args={[1, 1, GRID.x + 1, GRID.y + 1]} />
        </mesh>
      </Mill>
      <Chips emitter={emitter} />
    </group>
  )
}
