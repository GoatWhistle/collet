"use client"

import type { ReactNode } from "react"
import { BoxGeometry, type BufferGeometry, CylinderGeometry, type Material } from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

type Vec3 = readonly [number, number, number]

const cache = new Map<string, BufferGeometry>()

function shared(key: string, build: () => BufferGeometry): BufferGeometry {
  const found = cache.get(key)
  if (found !== undefined) return found
  const geometry = build()
  cache.set(key, geometry)
  return geometry
}

function boxGeometry(size: Vec3, radius: number | undefined): BufferGeometry {
  const least = Math.min(size[0], size[1], size[2])
  const bevel = Math.min(radius ?? 0.012, least * 0.18)
  return shared(`box:${size.join(":")}:${bevel}`, () =>
    bevel < 0.0015
      ? new BoxGeometry(size[0], size[1], size[2])
      : new RoundedBoxGeometry(size[0], size[1], size[2], 2, bevel),
  )
}

export interface BlockProps {
  readonly size: Vec3
  readonly at?: Vec3
  readonly rotation?: Vec3
  readonly material: Material
  readonly radius?: number
}

export function Block({
  size,
  at = [0, 0, 0],
  rotation = [0, 0, 0],
  material,
  radius,
}: BlockProps) {
  return (
    <mesh
      position={[...at]}
      rotation={[...rotation]}
      material={material}
      geometry={boxGeometry(size, radius)}
      dispose={null}
    />
  )
}

export interface RodProps {
  readonly radius: number
  readonly length: number
  readonly at?: Vec3
  readonly rotation?: Vec3
  readonly material: Material
  readonly top?: number
  readonly segments?: number
}

export function Rod({
  radius,
  length,
  at = [0, 0, 0],
  rotation = [0, 0, 0],
  material,
  top,
  segments = 32,
}: RodProps) {
  const geometry = shared(
    `rod:${radius}:${top ?? radius}:${length}:${segments}`,
    () => new CylinderGeometry(top ?? radius, radius, length, segments),
  )
  return (
    <mesh
      position={[...at]}
      rotation={[...rotation]}
      material={material}
      geometry={geometry}
      dispose={null}
    />
  )
}

export interface ScreenProps {
  readonly size: readonly [number, number]
  readonly at?: Vec3
  readonly rotation?: Vec3
  readonly material: Material
}

const PLANE = "plane"

export function Screen({ size, at = [0, 0, 0], rotation = [0, 0, 0], material }: ScreenProps) {
  const geometry = shared(PLANE, () => new BoxGeometry(1, 1, 1))
  return (
    <mesh
      position={[...at]}
      rotation={[...rotation]}
      scale={[size[0], size[1], 0.004]}
      material={material}
      geometry={geometry}
      dispose={null}
    />
  )
}

export interface GroupProps {
  readonly at?: Vec3
  readonly children: ReactNode
}

export function At({ at = [0, 0, 0], children }: GroupProps) {
  return <group position={[...at]}>{children}</group>
}
