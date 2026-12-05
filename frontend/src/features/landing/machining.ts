import type { Axes } from "@/components/three"
import { MILL_HEAD_BASE, MILL_TABLE_TOP, MILL_TIP_OFFSET } from "@/components/three"
import type { Emitter } from "./chip-field"
import { STOCK_MM, type Stock } from "./stock"
import { buildToolpath, buildTrack, type PathPoint, sampleTrack, type Track } from "./toolpath"

export const SCALE = 0.005
export const STOCK_BASE = MILL_TABLE_TOP + 0.05
const TOOL_RADIUS_MM = 3.2
const SPEED = 1.6
const PAUSE = 2.2
const SUBSTEPS = 4

export class Machining {
  readonly axes: Axes = { x: 0, y: 0, z: 0.45, spin: 1 }
  readonly emitter: Emitter = { active: false, x: 0, y: 0, z: 0 }
  private readonly track: Track = buildTrack(buildToolpath())
  private readonly point: PathPoint = { x: 0, y: 0, z: 0, cutting: false }
  private time = 0
  private rest = 0
  heat = 0
  tipY = STOCK_BASE

  constructor(private readonly stock: Stock) {}

  private idle(delta: number): void {
    this.rest += delta
    this.emitter.active = false
    if (this.rest > PAUSE) this.stock.restore(delta * 4)
    if (this.rest > PAUSE + 1.4) {
      this.stock.reset()
      this.time = 0
      this.rest = 0
    }
  }

  private advance(delta: number): void {
    for (let k = 1; k <= SUBSTEPS; k += 1) {
      sampleTrack(this.track, this.time + (delta * SPEED * k) / SUBSTEPS, this.point)
      if (this.point.z < 0)
        this.stock.cut(
          this.point.x,
          this.point.y,
          this.point.z,
          TOOL_RADIUS_MM,
          this.time / this.track.duration,
        )
    }
    this.time += delta * SPEED
    const p = this.point
    this.tipY = STOCK_BASE + (STOCK_MM.z + Math.min(p.z, 30)) * SCALE
    this.axes.x = -p.x * SCALE
    this.axes.y = p.y * SCALE
    this.axes.z = this.tipY - MILL_HEAD_BASE + MILL_TIP_OFFSET
    this.emitter.active = p.cutting
    this.emitter.y = this.tipY + 0.01
  }

  update(delta: number): void {
    if (this.time >= this.track.duration) this.idle(delta)
    else this.advance(delta)
    this.stock.flush()
    this.heat += ((this.emitter.active ? 1 : 0) - this.heat) * Math.min(1, delta * 8)
  }
}
