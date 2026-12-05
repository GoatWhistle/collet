"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import {
  BufferGeometry,
  Float32BufferAttribute,
  type Group,
  LineBasicMaterial,
  Vector3,
} from "three"
import { LabelBoard, scaleLabels } from "./ruler-board"
import {
  chooseSides,
  fadeParts,
  paint,
  placeParts,
  type RulerBox,
  type RulerMaterials,
  type RulerParts,
  type Sides,
  writeGuides,
} from "./ruler-frame"
import { innerValues, type RulerMark, stepOf } from "./ruler-layout"
import { RulerScale } from "./ruler-scale"
import { useRulerTexts } from "./ruler-texts"

export interface RulerProps {
  readonly width: number
  readonly depth: number
  readonly height: number
  readonly base: number
  readonly scale: number
  readonly unit: string
  readonly marks: readonly RulerMark[]
  readonly levels: readonly number[]
  readonly flipped: boolean
  readonly format: (value: number) => string
}

function partsOf(
  root: Group | null,
  row: Group | null,
  column: Group | null,
  post: Group | null,
  stem: Group | null,
): RulerParts | null {
  if (root === null || row === null || column === null || post === null || stem === null)
    return null
  return { root, row, column, post, stem }
}

function materialsOf(): RulerMaterials {
  const steel = () => new LineBasicMaterial({ transparent: true })
  return {
    along: steel(),
    across: steel(),
    height: steel(),
    signal: new LineBasicMaterial(),
    guide: new LineBasicMaterial({ transparent: true, opacity: 0.6 }),
  }
}

export function Ruler(props: RulerProps) {
  const { width, depth, height, base, scale, unit, marks, levels, flipped, format } = props
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const board = useMemo(() => new LabelBoard(), [])
  const fades = useMemo(() => new Map<string, number>(), [])
  const probe = useMemo(() => new Vector3(), [])
  const root = useRef<Group>(null)
  const row = useRef<Group>(null)
  const column = useRef<Group>(null)
  const post = useRef<Group>(null)
  const stem = useRef<Group>(null)
  const sides = useRef<Sides>({ front: null, left: null, tick: null })
  const step = stepOf(Math.max(width, depth))
  const rise = stepOf(height)
  const box: RulerBox = { width, depth, height, scale, base, step, rise }
  const points = useMemo(
    () =>
      marks.map((mark) => [(mark.x - width / 2) * scale, (depth / 2 - mark.y) * scale] as const),
    [marks, width, depth, scale],
  )
  const alongMarks = useMemo(
    () =>
      innerValues(
        marks.map((mark) => mark.x),
        width,
      ),
    [marks, width],
  )
  const acrossMarks = useMemo(
    () =>
      innerValues(
        marks.map((mark) => mark.y),
        depth,
      ),
    [marks, depth],
  )
  const levelMarks = useMemo(() => innerValues(levels, height), [levels, height])
  const specs = useMemo(() => {
    const list = [
      { name: "along", length: width, step, marks: alongMarks, zero: true, unit },
      { name: "across", length: depth, step, marks: acrossMarks, zero: false },
      { name: "height", length: height, step: rise, marks: levelMarks, zero: false },
    ].flatMap((item) => scaleLabels({ ...item, scale, format }))
    board.setSpecs(list)
    return list
  }, [
    board,
    width,
    depth,
    height,
    step,
    rise,
    alongMarks,
    acrossMarks,
    levelMarks,
    unit,
    scale,
    format,
  ])
  useRulerTexts(board, specs)
  const guides = useMemo(() => {
    const geometry = new BufferGeometry()
    const room = new Float32Array(Math.max(points.length, 1) * 36)
    geometry.setAttribute("position", new Float32BufferAttribute(room, 3))
    return geometry
  }, [points])
  const materials = useMemo(materialsOf, [])
  useEffect(() => () => guides.dispose(), [guides])
  useEffect(
    () => () => {
      for (const material of Object.values(materials)) material.dispose()
    },
    [materials],
  )
  useFrame((_, delta) => {
    const parts = partsOf(root.current, row.current, column.current, post.current, stem.current)
    if (parts === null) return
    const first = sides.current.front === null
    const local = parts.root.worldToLocal(probe.copy(camera.position))
    chooseSides(sides.current, local)
    placeParts(parts, sides.current, local, box, delta, first)
    writeGuides(guides, points, box, parts)
    parts.root.updateWorldMatrix(true, true)
    fadeParts(parts, box, fades, camera, size, delta, first)
    paint(materials, fades)
    board.layout(
      { along: parts.row, across: parts.column, height: parts.stem },
      camera,
      size,
      fades,
    )
  })
  const shared = { scale, signal: materials.signal }
  return (
    <group ref={root}>
      <lineSegments geometry={guides} material={materials.guide} />
      <group ref={row}>
        <RulerScale
          {...shared}
          length={width}
          step={step}
          marks={alongMarks}
          steel={materials.along}
        />
      </group>
      <group ref={column} rotation-y={Math.PI / 2}>
        <RulerScale
          {...shared}
          length={depth}
          step={step}
          marks={acrossMarks}
          steel={materials.across}
        />
      </group>
      <group ref={post}>
        <group ref={stem} rotation-z={flipped ? -Math.PI / 2 : Math.PI / 2}>
          <RulerScale
            {...shared}
            length={height}
            step={rise}
            marks={levelMarks}
            steel={materials.height}
          />
        </group>
      </group>
    </group>
  )
}
