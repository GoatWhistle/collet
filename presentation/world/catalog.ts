import type { PartGeometry } from "@/components/three/part/part-solid"
import parts from "./parts.json"

export const PART_CODES = ["NP-01", "NP-02", "NP-03", "NP-04"] as const
export type PartCode = (typeof PART_CODES)[number]

export const geometryOf = (code: PartCode): PartGeometry => (parts as unknown as Record<PartCode, PartGeometry>)[code]
