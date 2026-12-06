export type WorldState = "cover" | "shop" | "parts" | "factors" | "solution" | "reuse" | "ops" | "health"

export interface Pose {
  readonly target: readonly [number, number, number]
  readonly radius: number
  readonly theta: number
  readonly phi: number
  readonly fov: number
  readonly shift: number
  readonly blur: number
  readonly show: number
  readonly dissolve: number
  readonly cut: number
  readonly warn: number
  readonly belt: number
  readonly dof: number
  readonly ops: number
  readonly veil: number
  readonly dock: number
  readonly sink: number
  readonly drill: number
}

type Scalar = Exclude<keyof Pose, "target">
type Timing = Partial<Record<Scalar | "camera", readonly [number, number]>>

interface StateSpec {
  readonly pose: Pose
  readonly intro?: Partial<Pose>
  readonly timing: Timing
  readonly drift: number
}

const BASE: Pose = {
  target: [0, 1.15, 0],
  radius: 1.5,
  theta: 0.75,
  phi: 0.2,
  fov: 30,
  shift: 0,
  blur: 0,
  show: 0,
  dissolve: 0,
  cut: 1,
  warn: 0,
  belt: 0,
  dof: 0,
  ops: 0,
  veil: 0,
  dock: 0,
  sink: 0,
  drill: 0,
}

export const STATES: Record<WorldState, StateSpec> = {
  cover: {
    pose: { ...BASE, target: [0.05, 1.3, 0], radius: 6, theta: 0.9, phi: 0.12, fov: 30, shift: 7.2 },
    intro: { target: [0.05, 1.12, 0.05], radius: 1.25, theta: 0.5, phi: 0.04 },
    timing: { camera: [0, 3.6] },
    drift: 0.02,
  },
  shop: {
    pose: { ...BASE, target: [1.2, 1.3, 1.45], radius: 3.8, theta: 0.95, phi: 0.24, fov: 30, shift: -5.5, belt: 1 },
    timing: { camera: [0, 2.7], belt: [0.25, 1.9], cut: [0, 3] },
    drift: 0.03,
  },
  parts: {
    pose: { ...BASE, target: [0.35, 0.95, 0.75], radius: 5.6, theta: -0.48, phi: 0.27, fov: 30, belt: 1, blur: 1, show: 1 },
    timing: { camera: [0, 2.2], blur: [0.15, 0.9], show: [0.05, 1.6], shift: [0, 1.8] },
    drift: 0.02,
  },
  factors: {
    pose: { ...BASE, target: [0.35, 0.95, 0.75], radius: 5.3, theta: -0.4, phi: 0.25, fov: 30, belt: 1, blur: 1, show: 1, dissolve: 1, veil: 0.4 },
    timing: { camera: [0, 3], dissolve: [0.05, 1.5], veil: [0, 1.2] },
    drift: 0.02,
  },
  solution: {
    pose: { ...BASE, target: [0.35, 0.95, 0.75], radius: 5.3, theta: -0.4, phi: 0.25, fov: 30, belt: 1, blur: 1, show: 1, dissolve: 1, veil: 1, dock: 1 },
    intro: { veil: 1, dock: 1, dissolve: 1, show: 1, blur: 1 },
    timing: { camera: [0, 1.2], veil: [0, 0.9], dock: [0.1, 1.2] },
    drift: 0.01,
  },
  reuse: {
    pose: { ...BASE, target: [0.35, 0.95, 0.75], radius: 5.3, theta: -0.4, phi: 0.25, fov: 30, belt: 1, blur: 1, show: 1, dissolve: 1, veil: 1, dock: 1, sink: 1 },
    intro: { veil: 1, dock: 1, dissolve: 1, show: 1, blur: 1, sink: 1 },
    timing: { camera: [0, 1], sink: [0.1, 1.1] },
    drift: 0.01,
  },
  ops: {
    pose: { ...BASE, target: [0.35, 0.95, 0.75], radius: 5.3, theta: -0.4, phi: 0.25, fov: 30, belt: 1, blur: 1, ops: 1 },
    intro: { radius: 5.8, theta: -0.3, phi: 0.27, ops: 0 },
    timing: { camera: [0, 2.4], ops: [0, 3.4] },
    drift: 0.02,
  },
  health: {
    pose: { ...BASE, target: [0.05, 1.25, 0], radius: 6.3, theta: 0.66, phi: 0.2, fov: 30, shift: 0, cut: 0, blur: 1, veil: 1, drill: 1 },
    intro: { radius: 6.8, theta: 0.5, phi: 0.24, drill: 0, blur: 1, veil: 1 },
    timing: { camera: [0, 2.4], drill: [0, 4.5] },
    drift: 0.025,
  },
}

const SCALARS: readonly Scalar[] = ["radius", "theta", "phi", "fov", "shift", "blur", "show", "dissolve", "cut", "warn", "belt", "dof", "ops", "veil", "dock", "sink", "drill"]
const CAMERA: ReadonlySet<Scalar> = new Set(["radius", "theta", "phi", "fov", "shift"])

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
const out = (x: number) => 1 - (1 - x) ** 4

export interface Frame {
  target: [number, number, number]
  values: Record<Scalar, number>
}

class Director {
  state: WorldState | null = null
  private from: Frame = frameOf(BASE)
  private to: Frame = frameOf(BASE)
  private timing: Timing = {}
  private clock = 0
  readonly now: Frame = frameOf(BASE)
  drift = 0
  elapsed = 0

  enter(state: WorldState, snap: boolean, replay: boolean): void {
    const spec = STATES[state]
    const wasWorld = this.state !== null && !snap
    this.to = frameOf(spec.pose)
    this.timing = spec.timing
    this.drift = spec.drift
    if (!wasWorld || replay) {
      const intro = spec.intro ?? { radius: spec.pose.radius * 1.18, theta: spec.pose.theta + 0.18, phi: spec.pose.phi + 0.05 }
      this.from = frameOf({ ...spec.pose, ...intro })
    } else {
      this.from = { target: [...this.now.target], values: { ...this.now.values } }
    }
    this.state = state
    this.clock = snap ? 1e3 : 0
    this.elapsed = 0
    this.update(0)
  }

  leave(): void {
    this.state = null
  }

  update(delta: number): void {
    this.clock += delta
    this.elapsed += delta
    const camera = this.timing.camera ?? [0, 2.4]
    const k = inOut(clamp((this.clock - camera[0]) / camera[1]))
    for (let axis = 0; axis < 3; axis += 1) {
      this.now.target[axis] = (this.from.target[axis] ?? 0) + ((this.to.target[axis] ?? 0) - (this.from.target[axis] ?? 0)) * k
    }
    for (const key of SCALARS) {
      const own = this.timing[key]
      const progress = own ? out(clamp((this.clock - own[0]) / own[1])) : CAMERA.has(key) ? k : out(clamp(this.clock / 1.2))
      let a = this.from.values[key]
      const b = this.to.values[key]
      if (key === "theta") a = b + ((((a - b + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI
      this.now.values[key] = a + (b - a) * progress
    }
  }
}

function frameOf(pose: Pose): Frame {
  const values = {} as Record<Scalar, number>
  for (const key of SCALARS) values[key] = pose[key]
  return { target: [...pose.target], values }
}

export const director = new Director()

export const isWorldState = (value: string | undefined): value is WorldState =>
  value !== undefined && value in STATES
