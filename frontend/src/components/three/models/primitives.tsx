"use client"

import type { ReactNode } from "react"
import type { Material } from "three"

type Vec3 = readonly [number, number, number]

export interface BlockProps {
  readonly size: Vec3
  readonly at?: Vec3
  readonly rotation?: Vec3
  readonly material: Material
  readonly radius?: number
}

export function Block({ size, at = [0, 0, 0], rotation = [0, 0, 0], material }: BlockProps) {
  return (
    <mesh position={[...at]} rotation={[...rotation]} material={material}>
      <boxGeometry args={[...size]} />
    </mesh>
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
  return (
    <mesh position={[...at]} rotation={[...rotation]} material={material}>
      <cylinderGeometry args={[top ?? radius, radius, length, segments]} />
    </mesh>
  )
}

export interface GroupProps {
  readonly at?: Vec3
  readonly children: ReactNode
}

export function At({ at = [0, 0, 0], children }: GroupProps) {
  return <group position={[...at]}>{children}</group>
}
