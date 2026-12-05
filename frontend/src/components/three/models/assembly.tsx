"use client"

import type { BufferGeometry } from "three"
import type { MaterialKit } from "../materials/kit"
import { mergedGeometry, moved, type Piece, type Vec3 } from "./shapes"

export type Finish = Exclude<keyof MaterialKit, "tone">
export type Bag = Partial<Record<Finish, readonly Piece[]>>

type Built = readonly (readonly [Finish, BufferGeometry])[]

export function bag(...parts: readonly Bag[]): Bag {
  const out: Partial<Record<Finish, Piece[]>> = {}
  for (const part of parts)
    for (const [finish, pieces] of Object.entries(part) as [Finish, readonly Piece[]][])
      out[finish] = [...(out[finish] ?? []), ...pieces]
  return out
}

export function place(part: Bag, at?: Vec3, rotation?: Vec3, scale?: Vec3): Bag {
  const out: Partial<Record<Finish, Piece[]>> = {}
  for (const [finish, pieces] of Object.entries(part) as [Finish, readonly Piece[]][])
    out[finish] = moved(pieces, at, rotation, scale)
  return out
}

const built = new Map<string, Built>()

function assembled(id: string, build: () => Bag): Built {
  const found = built.get(id)
  if (found !== undefined) return found
  const parts = Object.entries(build()) as [Finish, readonly Piece[]][]
  const list = parts
    .filter(([, pieces]) => pieces.length > 0)
    .map(([finish, pieces]) => [finish, mergedGeometry(`${id}:${finish}`, () => pieces)] as const)
  built.set(id, list)
  return list
}

export interface AssemblyProps {
  readonly id: string
  readonly kit: MaterialKit
  readonly build: () => Bag
  readonly at?: Vec3
  readonly rotation?: Vec3
}

export function Assembly({ id, kit, build, at, rotation }: AssemblyProps) {
  const parts = assembled(id, build)
  return (
    <group
      position={at === undefined ? undefined : [...at]}
      rotation={rotation === undefined ? undefined : [...rotation]}
    >
      {parts.map(([finish, geometry]) => (
        <mesh key={finish} geometry={geometry} material={kit[finish]} dispose={null} />
      ))}
    </group>
  )
}
