import type { RulerMark } from "@/components/three"
import { type Feature, type PartProfile, ringBounds } from "@/components/three/part"

interface Placed {
  readonly feature: Feature
  readonly bounds: readonly [number, number, number, number]
}

function placed(profile: PartProfile): Placed[] {
  const [x0, y0, x1, y1] = profile.bounds
  return profile.features.flatMap((feature) => {
    const ring = feature.region[0]?.[0]
    if (ring === undefined) return []
    const bounds = ringBounds(ring)
    const whole = bounds[2] - bounds[0] > (x1 - x0) * 0.9 && bounds[3] - bounds[1] > (y1 - y0) * 0.9
    return whole ? [] : [{ feature, bounds }]
  })
}

export function rulerMarks(profile: PartProfile, faces: readonly string[] | null): RulerMark[] {
  const [x0, y0] = profile.bounds
  const items = placed(profile)
  const wanted = new Set(faces ?? [])
  const chosen =
    faces === null
      ? items.filter((item) => item.feature.radius !== null)
      : items.filter((item) => item.feature.faces.some((face) => wanted.has(face)))
  const marks = chosen.flatMap(({ feature, bounds: [a, b, c, d] }) =>
    feature.radius !== null
      ? [{ x: (a + c) / 2 - x0, y: (b + d) / 2 - y0 }]
      : [
          { x: a - x0, y: b - y0 },
          { x: c - x0, y: d - y0 },
        ],
  )
  const seen = new Map<string, RulerMark>()
  for (const mark of marks) seen.set(`${mark.x.toFixed(1)}:${mark.y.toFixed(1)}`, mark)
  return [...seen.values()]
}
