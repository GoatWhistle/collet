"use client"

import { Billboard } from "@react-three/drei"
import { useFrame, useThree } from "@react-three/fiber"
import { createContext, useContext, useEffect, useMemo, useRef } from "react"
import { Euler, Matrix4, type Mesh, MeshBasicMaterial, Quaternion, Vector3 } from "three"
import { scenePalette } from "../materials/palette"
import { glyphOf, useFontReady } from "./ruler-glyphs"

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
  const glyph = useMemo(
    () => (ready ? glyphOf(text, signal ? 600 : 500) : null),
    [ready, text, signal],
  )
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
  useEffect(() => {
    material.map = glyph?.texture ?? null
    material.needsUpdate = true
  }, [material, glyph])
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    const node = mesh.current
    if (node === null || glyph === null) return
    const palette = scenePalette()
    material.color.copy(signal ? palette.signal : palette.muted)
    material.opacity = fades?.get(scale) ?? 1
    if (flat) layFlat(node, at, camera.position, TEXT_HEIGHT * glyph.aspect)
    else node.scale.set(STAND_HEIGHT * glyph.aspect, STAND_HEIGHT, 1)
  })
  if (glyph === null) return null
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
