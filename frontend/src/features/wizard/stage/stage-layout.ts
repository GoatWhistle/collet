export interface Slot {
  readonly x: number
  readonly z: number
  readonly angle: number
}

const SPACING = 3.1
const RADIUS = 8

export function arcSlots(count: number): Slot[] {
  const step = SPACING / RADIUS
  const start = (-(count - 1) / 2) * step
  return Array.from({ length: count }, (_, index) => {
    const angle = start + index * step
    return {
      x: RADIUS * Math.sin(angle),
      z: RADIUS - 3.4 - RADIUS * Math.cos(angle),
      angle: -angle,
    }
  })
}

export function arcHalfWidth(count: number): number {
  const slots = arcSlots(Math.max(count, 1))
  const edge = slots[slots.length - 1]
  return (edge?.x ?? 0) + 1.4
}

export interface Shot {
  readonly position: readonly [number, number, number]
  readonly target: readonly [number, number, number]
}

const FOV = 35

export function shotFor(step: number, aspect: number, count: number): Shot {
  const fit = Math.max(1, 1.25 / Math.max(aspect, 0.3))
  if (step === 0) return { position: [0, 2.1, 6.6 * fit], target: [0, 0.2, 0] }
  if (step === 1) return { position: [3.4 * fit, 2.8, 5.2 * fit], target: [0, 0.15, 0] }
  const half = arcHalfWidth(count)
  const horizontal = Math.atan(Math.tan(((FOV / 2) * Math.PI) / 180) * Math.max(aspect, 0.3))
  const distance = Math.max(14, (half / Math.tan(horizontal)) * 1.3)
  return {
    position: [0, distance * 0.42, distance * 0.82],
    target: [0, 0.9, -1.2],
  }
}

export const PART_HOME = {
  close: { position: [0, 0, 0] as const, size: 2.4 },
  wide: { position: [0, 0, 2.6] as const, size: 1.3 },
}

export const TRAVEL_SIZE = 0.8
export const TRAVEL_HOP = 1.3
export const TRAVEL_SEGMENT = 1.15
