"use client"

import { Billboard } from "@react-three/drei"
import { useFrame, useThree } from "@react-three/fiber"
import { createContext, useContext, useEffect, useMemo, useRef } from "react"
import { Euler, Matrix4, type Mesh, MeshBasicMaterial, Quaternion, Vector3 } from "three"
import { sceneDark, scenePalette } from "../materials/palette"
import { type Glyph, glyphOf, useFontReady } from "./ruler-glyphs"

export const RulerFades = createContext<ReadonlyMap<string, number> | null>(null)

export const TEXT_HEIGHT = 0.15
const STAND_HEIGHT = 0.11
const anchor = new Vector3()
const size = new Vector3()
const turn = new Euler(0, 0, 0, "YXZ")
const spin = new Quaternion()
const pose = new Matrix4()
const local = new Matrix4()

function layFlat(
  node: Mesh,
  at: readonly [number, number, number],
  camera: Vector3,
  width: number,
) {
  const parent = node.parent
  if (parent === null) return
  parent.localToWorld(anchor.set(at[0], at[1], at[2]))
  turn.set(-Math.PI / 2, Math.atan2(camera.x - anchor.x, camera.z - anchor.z), 0)
  pose.compose(anchor, spin.setFromEuler(turn), size.set(width, TEXT_HEIGHT, 1))
  local.copy(parent.matrixWorld).invert().multiply(pose)
  local.decompose(node.position, node.quaternion, node.scale)
}

function dressText(
  material: MeshBasicMaterial,
  text: string,
  signal: boolean,
  fade: number,
): Glyph {
  const palette = scenePalette()
  const dark = sceneDark()
  const glyph = glyphOf(text, signal || dark ? 600 : 500)
  if (material.map !== glyph.texture) {
    material.map = glyph.texture
    material.needsUpdate = true
  }
  const plain = dark ? palette.ink : palette.muted
  material.color.copy(signal ? palette.signal : plain)
  material.opacity = (signal || !dark ? 1 : 0.86) * fade
  return glyph
}

export interface RulerTextProps {
  readonly text: string
  readonly at: readonly [number, number, number]
  readonly signal: boolean
  readonly scale: string
  readonly flat: boolean
  readonly overlay?: boolean
}

export function RulerText({ text, at, signal, scale, flat, overlay }: RulerTextProps) {
  const ready = useFontReady()
  const fades = useContext(RulerFades)
  const mesh = useRef<Mesh>(null)
  const camera = useThree((state) => state.camera)
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: overlay !== true,
        toneMapped: false,
      }),
    [overlay],
  )
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    const node = mesh.current
    if (node === null || !ready) return
    const glyph = dressText(material, text, signal, fades?.get(scale) ?? 1)
    if (flat) layFlat(node, at, camera.position, TEXT_HEIGHT * glyph.aspect)
    else node.scale.set(STAND_HEIGHT * glyph.aspect, STAND_HEIGHT, 1)
  })
  if (!ready) return null
  if (!flat)
    return (
      <Billboard position={[...at]}>
        <mesh ref={mesh} material={material} renderOrder={overlay === true ? 10 : 1}>
          <planeGeometry />
        </mesh>
      </Billboard>
    )
  return (
    <mesh ref={mesh} material={material} renderOrder={1}>
      <planeGeometry />
    </mesh>
  )
}
