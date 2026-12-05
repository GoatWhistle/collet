"use client"

import type { ThreeEvent } from "@react-three/fiber"
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { BufferGeometry, Float32BufferAttribute, type Group, type ShaderMaterial } from "three"
import { createStageTone, edgeMaterial } from "@/components/three/materials/metal"
import { type PartProfile, type StageMesh, StageModel, useStageLook } from "@/components/three/part"
import { type Place, STAGE_FRONT, type StageData, type StageLayout } from "./stages"

export type StageMode = "idle" | "focus" | "dim"

export interface StageItemProps {
  readonly stage: StageData
  readonly place: Place
  readonly layout: StageLayout
  readonly profile: PartProfile | null
  readonly mesh: StageMesh | undefined
  readonly changed: boolean
  readonly mode: StageMode
  readonly hovered: boolean
  readonly shadow: ShaderMaterial
  readonly onSelect: (index: number) => void
  readonly onHover: (index: number | null) => void
}

const LEAN = 0.97
const FOCUS_LEAN = 1.22
const REST = 1.12

function approach(current: number, goal: number, delta: number, rate = 6): number {
  return current + (goal - current) * (1 - Math.exp(-rate * Math.min(delta, 0.05)))
}

function cornerMarks(halfX: number, halfZ: number, arm: number): BufferGeometry {
  const lines: number[] = []
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x = sx * halfX
      const z = sz * halfZ
      lines.push(x, 0, z, x - sx * arm, 0, z, x, 0, z, x, 0, z - sz * arm)
    }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(lines, 3))
  geometry.setAttribute("aKind", new Float32BufferAttribute(new Array(lines.length / 3).fill(0), 1))
  return geometry
}

function lookGoal(stage: StageData, changed: boolean, mode: StageMode, hovered: boolean) {
  const lit = mode === "focus" || hovered
  const strength = mode === "focus" ? 1 : hovered ? 0.85 : 0.5
  return {
    dim: mode === "dim" ? 0.6 : stage.kind === "blocked" ? 0.5 : 0,
    glow: lit ? 0.05 : 0,
    fresh: changed && stage.kind !== "blocked" ? strength : 0,
    trace: stage.traced ? strength : 0,
  }
}

const POSES = {
  focus: { lift: 0.2, lean: FOCUS_LEAN, sway: 0.38, scale: 1.12, mark: 1 },
  idle: { lift: 0, lean: LEAN, sway: 0, scale: 1, mark: 0 },
  dim: { lift: 0, lean: LEAN, sway: 0, scale: 0.96, mark: 0 },
} as const

function poseGoal(mode: StageMode, hovered: boolean) {
  const pose = POSES[mode]
  return hovered && mode !== "focus" ? { ...pose, lift: 0.08, mark: 0.7 } : pose
}

export function StageItem(props: StageItemProps) {
  const { stage, place, layout, profile, mesh, changed, mode, hovered, shadow, onSelect, onHover } =
    props
  const look = useStageLook(layout.span, lookGoal(stage, changed, mode, hovered))
  const root = useRef<Group>(null)
  const pose = useRef<Group>(null)
  const echo = useRef<Group>(null)
  const reveal = useRef(0)
  const half = (layout.pitch - 0.6) / 2 + 0.18
  const markTone = useMemo(() => createStageTone(), [])
  const markMaterial = useMemo(() => edgeMaterial(markTone), [markTone])
  const marks = useMemo(() => cornerMarks(half, 0.62, 0.16), [half])
  useEffect(
    () => () => {
      markMaterial.dispose()
      marks.dispose()
    },
    [markMaterial, marks],
  )

  useFrame(({ clock }, delta) => {
    const node = pose.current
    if (node === null || root.current === null) return
    const home = mode === "focus" ? STAGE_FRONT : place[2]
    root.current.position.x = approach(root.current.position.x, place[0], delta, 5)
    root.current.position.z = approach(root.current.position.z, home, delta, 5)
    reveal.current = approach(reveal.current, mesh === undefined ? 0 : 1, delta, 5)
    const sway = Math.sin(clock.elapsedTime * 0.55 + stage.index * 0.7)
    const goal = poseGoal(mode, hovered)
    node.position.y = approach(node.position.y, REST + goal.lift + sway * 0.015, delta)
    node.rotation.x = approach(node.rotation.x, goal.lean, delta, 4)
    node.rotation.y = approach(node.rotation.y, sway * goal.sway, delta, 3)
    node.scale.setScalar(approach(node.scale.x, goal.scale * (0.6 + 0.4 * reveal.current), delta))
    echo.current?.position.copy(node.position)
    echo.current?.rotation.copy(node.rotation)
    echo.current?.scale.copy(node.scale)
    markTone.trace.value = approach(markTone.trace.value, goal.mark, delta, 8)
  })

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect(stage.index)
  }
  const turn = layout.turned ? Math.PI / 2 : 0
  const solid =
    profile !== null && mesh !== undefined
      ? (mirror: boolean) => (
          <group rotation-y={turn} rotation-z={stage.flipped ? Math.PI : 0}>
            <StageModel
              mesh={mesh}
              profile={profile}
              look={look}
              size={layout.size}
              mirror={mirror}
            />
          </group>
        )
      : null

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a three.js group, its keyboard equivalent is the step strip
    <group
      ref={root}
      position={[...place]}
      onClick={select}
      onPointerOver={(event) => {
        event.stopPropagation()
        onHover(stage.index)
      }}
      onPointerOut={() => onHover(null)}
    >
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} material={shadow} renderOrder={-2}>
        <planeGeometry args={[half * 2 + 0.5, 1.7]} />
      </mesh>
      <lineSegments geometry={marks} material={markMaterial} position-y={0.008} renderOrder={2} />
      <group ref={pose} position-y={REST} rotation-x={LEAN}>
        {solid?.(false)}
      </group>
      <group scale-y={-1}>
        <group ref={echo} position-y={REST} rotation-x={LEAN}>
          {solid?.(true)}
        </group>
      </group>
    </group>
  )
}
