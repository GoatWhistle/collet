import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from "three"

export const LANE_Z = 1.15
const WIDTH = 0.42
const SAMPLES_PER_STATION = 24

export interface Track {
  readonly curve: CatmullRomCurve3
  readonly geometry: BufferGeometry
  readonly length: number
  readonly stationT: readonly number[]
  readonly stationAlong: readonly number[]
}

export interface TrackStop {
  readonly position: readonly [number, number, number]
}

export function buildTrack(stations: readonly TrackStop[]): Track {
  const fronts = stations.map((s) => new Vector3(s.position[0], 0.012, s.position[2] + LANE_Z))
  const first = fronts[0] ?? new Vector3()
  const last = fronts.at(-1) ?? first
  const points = [
    first.clone().add(new Vector3(-1.6, 0, 0)),
    ...fronts,
    last.clone().add(new Vector3(1.6, 0, 0)),
  ]
  const curve = new CatmullRomCurve3(points, false, "centripetal")
  const samples = Math.max(2, points.length * SAMPLES_PER_STATION)
  const position = new Float32Array(samples * 2 * 3)
  const track = new Float32Array(samples * 2 * 2)
  const index: number[] = []
  const lengths = curve.getLengths(samples - 1)
  const tangent = new Vector3()
  const side = new Vector3()
  for (let i = 0; i < samples; i += 1) {
    const t = i / (samples - 1)
    const point = curve.getPoint(t)
    curve.getTangent(t, tangent)
    side
      .set(-tangent.z, 0, tangent.x)
      .normalize()
      .multiplyScalar(WIDTH / 2)
    position.set(
      [point.x - side.x, point.y, point.z - side.z, point.x + side.x, point.y, point.z + side.z],
      i * 6,
    )
    const along = lengths[i] ?? 0
    track.set([along, 0, along, 1], i * 4)
    if (i > 0) {
      const a = (i - 1) * 2
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(position, 3))
  geometry.setAttribute("aTrack", new BufferAttribute(track, 2))
  geometry.setIndex(index)
  const stationT = fronts.map((_, i) => (i + 1) / (points.length - 1))
  const total = lengths.at(-1) ?? 0
  const stationAlong = stationT.map((t) => lengths[Math.round(t * (samples - 1))] ?? 0)
  return { curve, geometry, length: total, stationT, stationAlong }
}
