import type { Axes } from "@/components/three/models/axes"
import { MILL_HEAD_BASE } from "@/components/three/models/mill/constants"
import { Machining, SCALE } from "@/features/landing/machining"
import { Stock } from "@/features/landing/stock"
import { Field, Ribbons, type Source } from "./particles"
import { Rng } from "./rng"

export const STEP = 1 / 60
export const PRIME = 21

const PARK: Axes = { x: 0.05, y: 0.02, z: 0.42, spin: 1 }

export class Cell {
  readonly stock = new Stock(SCALE)
  private machining = new Machining(this.stock)
  readonly axes: Axes = { ...PARK }
  readonly sparks = new Ribbons(260, 0.0032)
  readonly chips = new Field({
    count: 220,
    size: [1.6, 3.2],
    speed: [0.25, 0.75],
    lift: [0.4, 1.1],
    decay: [0.9, 1.5],
    gravity: -3.4,
    drag: 0.3,
    grow: 0,
  })
  readonly mist = new Field({
    count: 90,
    size: [26, 52],
    speed: [0.03, 0.12],
    lift: [0.05, 0.2],
    decay: [0.35, 0.6],
    gravity: 0.04,
    drag: 0.6,
    grow: 2.2,
  })
  private readonly rng = new Rng(20261206)
  readonly source: Source = { active: false, rate: 0, x: 0, y: 0, z: 0 }
  heat = 0
  cutting = 1
  headY = MILL_HEAD_BASE + PARK.z

  reset(): void {
    this.stock.reset()
    this.machining = new Machining(this.stock)
    this.sparks.clear()
    this.chips.clear()
    this.mist.clear()
    this.rng.reset()
    this.heat = 0
  }

  prime(seconds = PRIME): void {
    this.reset()
    for (let t = 0; t < seconds; t += STEP) this.step(STEP)
  }

  step(delta: number): void {
    const m = this.machining
    if (this.cutting > 0.5) {
      m.update(delta)
      this.axes.x = m.axes.x
      this.axes.y = m.axes.y
      this.axes.z = m.axes.z
      this.axes.spin = 1
    } else {
      this.axes.x += (PARK.x - this.axes.x) * Math.min(1, delta * 3)
      this.axes.y += (PARK.y - this.axes.y) * Math.min(1, delta * 3)
      this.axes.z += (PARK.z - this.axes.z) * Math.min(1, delta * 3)
      this.axes.spin = 1
      m.emitter.active = false
      m.heat *= Math.exp(-delta * 6)
    }
    this.headY = MILL_HEAD_BASE + this.axes.z
    this.heat = m.heat
    const s = this.source
    s.active = m.emitter.active
    s.x = 0
    s.y = m.tipY + 0.004
    s.z = 0
    this.sparks.step({ ...s, rate: 150 }, delta, this.rng)
    this.chips.step({ ...s, rate: 70 }, delta, this.rng)
    this.mist.step({ ...s, y: s.y + 0.03, rate: 16 }, delta, this.rng)
    this.stock.flush()
  }

  get tipY(): number {
    return this.machining.tipY
  }
}
