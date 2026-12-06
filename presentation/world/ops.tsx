import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef } from "react"
import { Euler, type Group, type Material, MeshBasicMaterial, type PerspectiveCamera, Quaternion, Vector3 } from "three"
import type { MaterialKit } from "@/components/three/materials/kit"
import { scenePalette } from "@/components/three/materials/palette"
import { Block } from "@/components/three/models/primitives"
import { PartModel } from "@/components/three/part/part-model"
import { geometryOf } from "./catalog"
import { director } from "./director"
import { SHOWCASE_LAYER } from "./showcase"

type Vec = readonly [number, number, number]

const W = 1920
const H = 1080
const SPAN = 104
const LIFT = -0.08
const LINE = 0.0026
const AT: readonly [number, number] = [960, 600]
const FROM: readonly [number, number] = [1480, 660]
const DEPTH = 3
const SIZE = 1.05

const m = (x: number, y: number, z: number): Vec => [(x - 52) / SPAN, LIFT + z / SPAN, -(y - 34) / SPAN]

export const ANCHORS: Record<string, Vec> = {
  base: m(30, 0, 0),
  contour: m(0, 44, 8),
  step: m(101, 22, 15),
  pocket: m(50, 35, 11),
  h01: m(16, 12, 16),
  h02: m(88, 12, 16),
  h03: m(16, 56, 16),
  h04: m(88, 56, 16),
}

export const anchors: Record<string, [number, number]> = {}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const out = (x: number) => 1 - (1 - x) ** 3

function Segment({ from, to, material }: { readonly from: Vec; readonly to: Vec; readonly material: Material }) {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const dz = to[2] - from[2]
  const size: Vec = [Math.max(Math.abs(dx), LINE), Math.max(Math.abs(dy), LINE), Math.max(Math.abs(dz), LINE)]
  return <Block size={size} at={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]} material={material} />
}

function Frame({ x0, y0, x1, y1, z, material }: { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number; readonly z: number; readonly material: Material }) {
  return (
    <group>
      <Segment from={m(x0, y0, z)} to={m(x1, y0, z)} material={material} />
      <Segment from={m(x0, y1, z)} to={m(x1, y1, z)} material={material} />
      <Segment from={m(x0, y0, z)} to={m(x0, y1, z)} material={material} />
      <Segment from={m(x1, y0, z)} to={m(x1, y1, z)} material={material} />
    </group>
  )
}

function Ring({ at, radius, material, tube = 0.0022 }: { readonly at: Vec; readonly radius: number; readonly material: Material; readonly tube?: number }) {
  return (
    <mesh position={[...at]} rotation={[Math.PI / 2, 0, 0]} material={material}>
      <torusGeometry args={[radius / SPAN, tube, 10, 56]} />
    </mesh>
  )
}

const ORDER = ["base", "contour", "step", "pocket", "holes", "h04"] as const

export function OpsPart({ kit }: { readonly kit: MaterialKit }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const root = useRef<Group>(null)
  const node = useRef<Group>(null)
  const marks = useRef<Record<string, Group | null>>({})
  const temp = useMemo(() => ({ v: new Vector3(), q: new Quaternion(), e: new Euler() }), [])
  const lamp = useMemo(() => new MeshBasicMaterial({ color: scenePalette().signal.clone().multiplyScalar(0.55).convertLinearToSRGB() }), [])

  useLayoutEffect(() => {
    root.current?.traverse((child) => child.layers.set(SHOWCASE_LAYER))
  })

  useFrame(() => {
    const group = root.current
    const part = node.current
    if (!group || !part) return
    const v = 1 - Math.pow(1 - clamp(director.now.values.ops), 0.25)
    group.visible = v > 0.001
    if (!group.visible) return
    group.position.copy(camera.position)
    group.quaternion.copy(camera.quaternion)
    const half = DEPTH * Math.tan((camera.fov * Math.PI) / 360)
    const appear = clamp(v / 0.3)
    const glide = appear < 0.5 ? 4 * appear ** 3 : 1 - (-2 * appear + 2) ** 3 / 2
    const px = FROM[0] + (AT[0] - FROM[0]) * glide
    const py = FROM[1] + (AT[1] - FROM[1]) * glide
    part.position.set(((px / W) * 2 - 1) * half * (W / H), (1 - (py / H) * 2) * half, -DEPTH)
    temp.e.set(0.6, 0.5 + (1 - glide) * 0.35, 0)
    part.quaternion.setFromEuler(temp.e)
    const fade = out(clamp(v / 0.08))
    part.scale.setScalar(Math.max(SIZE * (0.62 + 0.38 * glide) * fade, 1e-4))
    ORDER.forEach((key, i) => {
      const mark = marks.current[key]
      if (!mark) return
      const k = out(clamp((v - 0.3 - i * 0.1) / 0.14))
      mark.visible = k > 0.01
      mark.scale.setScalar(Math.max(0.6 + 0.4 * k, 1e-4))
    })
    camera.updateMatrixWorld()
    group.updateMatrixWorld(true)
    for (const [name, local] of Object.entries(ANCHORS)) {
      temp.v.set(local[0], local[1], local[2]).applyMatrix4(part.matrixWorld).project(camera)
      anchors[name] = [((temp.v.x + 1) / 2) * W, ((1 - temp.v.y) / 2) * H]
    }
  })

  const mark = (key: (typeof ORDER)[number]) => (value: Group | null) => {
    marks.current[key] = value
  }

  return (
    <group ref={root} visible={false}>
      <group ref={node}>
        <PartModel geometry={geometryOf("NP-01")} kit={kit} size={1} lift={LIFT} />
        <group ref={mark("base")}>
          <Frame x0={-0.3} y0={-0.3} x1={104.3} y1={68.3} z={0.2} material={lamp} />
        </group>
        <group ref={mark("contour")}>
          <Frame x0={-0.4} y0={-0.4} x1={104.4} y1={68.4} z={8} material={lamp} />
        </group>
        <group ref={mark("step")}>
          <Segment from={m(98, -0.3, 16.3)} to={m(98, 68.3, 16.3)} material={lamp} />
          <Segment from={m(98.2, -0.3, 14.3)} to={m(104.3, -0.3, 14.3)} material={lamp} />
          <Segment from={m(104.3, -0.3, 14.3)} to={m(104.3, 68.3, 14.3)} material={lamp} />
        </group>
        <group ref={mark("pocket")}>
          <Frame x0={27} y0={23} x1={73} y1={47} z={16.3} material={lamp} />
          <Frame x0={29} y0={25} x1={71} y1={45} z={11.3} material={lamp} />
        </group>
        <group ref={mark("holes")}>
          <Ring at={m(16, 12, 16.3)} radius={4.2} material={lamp} />
          <Ring at={m(88, 12, 16.3)} radius={4.2} material={lamp} />
          <Ring at={m(16, 56, 16.3)} radius={4.2} material={lamp} />
        </group>
        <group ref={mark("h04")}>
          <Ring at={m(88, 56, 16.3)} radius={5.8} material={lamp} tube={0.003} />
          <Ring at={m(88, 56, 16.3)} radius={8.4} material={lamp} tube={0.0018} />
        </group>
      </group>
    </group>
  )
}
