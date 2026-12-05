import type { usePartGeometry } from "@/lib/api"

export type PartGeometry = NonNullable<ReturnType<typeof usePartGeometry>["data"]>

export function partSpan(geometry: PartGeometry): number {
  const size = geometry.box.high.map((value, axis) => value - (geometry.box.low[axis] ?? 0))
  return Math.max(...size, 1)
}
