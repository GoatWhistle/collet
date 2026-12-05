export interface Axes {
  x: number
  y: number
  z: number
  spin: number
}

export function idleAxes(t: number, phase = 0): Axes {
  const p = t * 0.55 + phase
  return {
    x: Math.sin(p) * 0.28,
    y: Math.sin(p * 0.7 + 1.1) * 0.12,
    z: 0.12 + Math.max(0, Math.sin(p * 1.3)) * 0.1,
    spin: 1,
  }
}

export function approach(current: number, goal: number, delta: number, rate = 6): number {
  return current + (goal - current) * (1 - Math.exp(-rate * Math.min(delta, 0.05)))
}
