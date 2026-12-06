import { useFrame, useThree } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { Color, DoubleSide, type Mesh, type Group, MeshBasicMaterial, type ShaderMaterial, TorusGeometry } from "three"
import { scenePalette } from "@/components/three/materials/palette"
import type { MaterialKit } from "@/components/three/materials/kit"
import { Mill } from "@/components/three/models/mill/mill"
import { ContactShadow } from "@/components/three/stage/floor"
import { STOCK_BASE } from "@/features/landing/machining"
import { GRID } from "@/features/landing/stock"
import type { Cell } from "./cell"
import { director } from "./director"
import { glowMaterial, pointMaterial, ribbonMaterial } from "./shaders"

export interface MachineProps {
  readonly kit: MaterialKit
  readonly cell: Cell
  readonly stockRef: React.RefObject<Mesh | null>
}

export function Machine({ kit, cell, stockRef }: MachineProps) {
  const camera = useThree((state) => state.camera)
  const axes = useMemo(() => ({ current: cell.axes }), [cell])
  const glow = useRef<Mesh>(null)
  const warnGlow = useRef<Mesh>(null)
  const ring = useRef<Group>(null)
  const looks = useMemo(() => {
    const palette = scenePalette()
    const hot = palette.spark.clone().lerp(new Color(1, 0.86, 0.45), 0.35)
    const warn = palette.warning.clone()
    return {
      sparks: ribbonMaterial(hot, palette.spark.clone().multiplyScalar(0.55)),
      chips: pointMaterial(palette.aluminum.clone().multiplyScalar(0.62), 3.2, 0, 0.95),
      mist: pointMaterial(palette.haze.clone().lerp(palette.signal, 0.25), 3, 1, 0.16),
      glow: glowMaterial(palette.spark.clone()),
      warn: glowMaterial(warn),
      ring: new MeshBasicMaterial({ color: warn.clone().convertLinearToSRGB(), transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }),
      torus: new TorusGeometry(0.118, 0.006, 12, 72),
    }
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const v = director.now.values
    cell.cutting = v.cut
    cell.sparks.layout(camera.position)
    const uniforms = cell.stock.material.uniforms
    if (uniforms.uHeat) uniforms.uHeat.value = cell.heat
    uniforms.uTool?.value.set(0, cell.tipY, 0)
    if (stockRef.current) stockRef.current.visible = v.show < 0.02
    if (glow.current) {
      glow.current.position.set(0, cell.tipY + 0.006, 0)
      glow.current.quaternion.copy(camera.quaternion)
      const flicker = 0.85 + 0.15 * Math.sin(t * 37) * Math.sin(t * 23)
      ;(glow.current.material as ShaderMaterial).uniforms.uStrength!.value = cell.heat * flicker * 1.1
    }
    const pulse = 0.72 + 0.28 * Math.sin(t * 2.4)
    if (ring.current) {
      ring.current.position.set(0, cell.headY - 0.3, 0)
      ring.current.visible = v.warn > 0.01
      looks.ring.opacity = v.warn * (0.55 + 0.35 * pulse)
    }
    if (warnGlow.current) {
      warnGlow.current.position.set(0, cell.headY - 0.31, 0)
      warnGlow.current.quaternion.copy(camera.quaternion)
      warnGlow.current.visible = v.warn > 0.01
      ;(warnGlow.current.material as ShaderMaterial).uniforms.uStrength!.value = v.warn * 0.6 * pulse
    }
  })

  return (
    <group>
      <ContactShadow size={[3, 2.3]} soft={2.2} strength={0.5} y={0.003} />
      <ContactShadow size={[2.2, 1.5]} soft={0.45} strength={1.5} y={0.009} />
      <Mill kit={kit} axes={axes} enclosure={false}>
        <mesh ref={stockRef} material={cell.stock.material} position={[0, STOCK_BASE, 0]} frustumCulled={false}>
          <planeGeometry args={[1, 1, GRID.x + 1, GRID.y + 1]} />
        </mesh>
      </Mill>
      <mesh geometry={cell.sparks.geometry} material={looks.sparks} frustumCulled={false} renderOrder={4} />
      <points geometry={cell.chips.geometry} material={looks.chips} frustumCulled={false} renderOrder={3} />
      <points geometry={cell.mist.geometry} material={looks.mist} frustumCulled={false} renderOrder={5} />
      <mesh ref={glow} material={looks.glow} renderOrder={6} frustumCulled={false}>
        <planeGeometry args={[0.16, 0.16]} />
      </mesh>
      <group ref={ring}>
        <mesh geometry={looks.torus} material={looks.ring} rotation-x={Math.PI / 2} renderOrder={6} />
        <mesh geometry={looks.torus} material={looks.ring} rotation-x={Math.PI / 2} position-y={-0.05} scale={0.82} renderOrder={6} />
      </group>
      <mesh ref={warnGlow} material={looks.warn} renderOrder={7} frustumCulled={false}>
        <planeGeometry args={[0.7, 0.7]} />
      </mesh>
    </group>
  )
}
