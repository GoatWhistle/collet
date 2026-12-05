import { BufferGeometry, Float32BufferAttribute } from "three"

export interface Twist {
  readonly radius: number
  readonly length: number
  readonly flutes: number
  readonly depth: number
  readonly turns: number
  readonly lead: number
  readonly floor?: number
  readonly samples?: number
  readonly rings?: number
}

function profile(radius: number, flutes: number, depth: number, samples: number): number[] {
  const points: number[] = []
  for (let index = 0; index < samples; index += 1) {
    const angle = (index / samples) * Math.PI * 2
    const warped = angle + 0.22 * Math.sin(flutes * angle)
    const groove = Math.max(0, Math.cos(flutes * warped))
    const cut = groove * groove * (3 - 2 * groove)
    const r = radius * (1 - depth * cut)
    points.push(Math.cos(angle) * r, Math.sin(angle) * r)
  }
  return points
}

function taper(t: number, lead: number, floor: number): number {
  if (lead <= 0 || t < 1 - lead) return 1
  return Math.max(floor, 1 - ((1 - floor) * (t - (1 - lead))) / lead)
}

export function twistGeometry(spec: Twist): BufferGeometry {
  const samples = spec.samples ?? 72
  const rings = spec.rings ?? 64
  const flat = profile(spec.radius, spec.flutes, spec.depth, samples)
  const positions: number[] = []
  const indices: number[] = []
  for (let ring = 0; ring <= rings; ring += 1) {
    const t = ring / rings
    const angle = spec.turns * t
    const scale = taper(t, spec.lead, spec.floor ?? 0.04)
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    for (let index = 0; index < samples; index += 1) {
      const x = flat[index * 2] ?? 0
      const z = flat[index * 2 + 1] ?? 0
      positions.push((x * cos - z * sin) * scale, t * spec.length, (x * sin + z * cos) * scale)
    }
  }
  for (let ring = 0; ring < rings; ring += 1)
    for (let index = 0; index < samples; index += 1) {
      const a = ring * samples + index
      const b = ring * samples + ((index + 1) % samples)
      const c = a + samples
      const d = b + samples
      indices.push(a, c, b, b, c, d)
    }
  const tip = positions.length / 3
  positions.push(0, spec.length * (1 + 0.002), 0)
  const top = rings * samples
  for (let index = 0; index < samples; index += 1)
    indices.push(top + index, tip, top + ((index + 1) % samples))
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
