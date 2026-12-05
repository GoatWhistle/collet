"use client"

import type { ReactNode } from "react"
import { BoxGeometry, type Material } from "three"
import {
  boxGeometry,
  mergedGeometry,
  type Piece,
  type Profile,
  rodGeometry,
  shared,
  turnedGeometry,
  type Vec3,
} from "./shapes"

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
  readonly bevel?: number
}

export function Rod({
  radius,
  length,
  at = [0, 0, 0],
  rotation = [0, 0, 0],
  material,
  top,
  segments = 32,
  bevel,
}: RodProps) {
  return (
    <mesh
      position={[...at]}
      rotation={[...rotation]}
      material={material}
      geometry={rodGeometry(radius, length, top ?? radius, segments, bevel)}
      dispose={null}
    />
  )
}

export interface TurnedProps {
  readonly profile: Profile
  readonly at?: Vec3
  readonly rotation?: Vec3
  readonly material: Material
  readonly segments?: number
  readonly round?: number
}

export function Turned({
  profile,
  at = [0, 0, 0],
  rotation = [0, 0, 0],
  material,
  segments = 48,
  round,
}: TurnedProps) {
  return (
    <mesh
      position={[...at]}
      rotation={[...rotation]}
      material={material}
      geometry={turnedGeometry(profile, segments, round)}
      dispose={null}
    />
  )
}

export interface ClusterProps {
  readonly id: string
  readonly material: Material
  readonly build: () => readonly Piece[]
  readonly at?: Vec3
  readonly rotation?: Vec3
}

export function Cluster({
  id,
  material,
  build,
  at = [0, 0, 0],
  rotation = [0, 0, 0],
}: ClusterProps) {
  return (
    <mesh
      position={[...at]}
      rotation={[...rotation]}
      material={material}
      geometry={mergedGeometry(id, build)}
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
