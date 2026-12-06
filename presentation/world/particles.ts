import { BufferAttribute, BufferGeometry, Vector3 } from "three"
import type { Rng } from "./rng"

export interface Source {
  active: boolean
  rate: number
  x: number
  y: number
  z: number
}

const GRAVITY = -3.2

export class Ribbons {
  readonly geometry = new BufferGeometry()
  private readonly positions: Float32Array
  private readonly lifeAttr: Float32Array
  private readonly pos: Float32Array
  private readonly vel: Float32Array
  private readonly life: Float32Array
  private readonly decay: Float32Array
  private carry = 0
  private readonly dir = new Vector3()
  private readonly side = new Vector3()
  private readonly view = new Vector3()

  constructor(private readonly count: number, private readonly width: number) {
    this.positions = new Float32Array(count * 12)
    this.lifeAttr = new Float32Array(count * 4)
    const head = new Float32Array(count * 4)
    const index = new Uint16Array(count * 6)
    for (let i = 0; i < count; i += 1) {
      head.set([1, 1, 0, 0], i * 4)
      index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6)
    }
    this.pos = new Float32Array(count * 3)
    this.vel = new Float32Array(count * 3)
    this.life = new Float32Array(count)
    this.decay = new Float32Array(count)
    this.geometry.setAttribute("position", new BufferAttribute(this.positions, 3))
    this.geometry.setAttribute("aLife", new BufferAttribute(this.lifeAttr, 1))
    this.geometry.setAttribute("aHead", new BufferAttribute(head, 1))
    this.geometry.setIndex(new BufferAttribute(index, 1))
  }

  clear(): void {
    this.life.fill(0)
    this.carry = 0
  }

  step(source: Source, delta: number, rng: Rng): void {
    this.carry += source.active ? source.rate * delta : 0
    for (let i = 0; i < this.count; i += 1) {
      const p = i * 3
      if (this.life[i]! > 0) {
        this.vel[p + 1]! += GRAVITY * delta
        for (let a = 0; a < 3; a += 1) this.pos[p + a]! += this.vel[p + a]! * delta
        if (this.pos[p + 1]! < source.y - 0.06 && this.vel[p + 1]! < 0) {
          this.vel[p + 1] = -this.vel[p + 1]! * 0.25
          this.vel[p]! *= 0.5
          this.vel[p + 2]! *= 0.5
        }
        this.life[i]! -= delta * this.decay[i]!
      } else if (this.carry >= 1) {
        this.carry -= 1
        const angle = rng.range(0, Math.PI * 2)
        const speed = rng.range(0.9, 2.6)
        const lift = rng.range(0.35, 1.5)
        this.pos.set([source.x + Math.cos(angle) * 0.012, source.y, source.z + Math.sin(angle) * 0.012], p)
        this.vel.set([Math.cos(angle) * speed, lift, Math.sin(angle) * speed], p)
        this.life[i] = 1
        this.decay[i] = rng.range(1.6, 3.4)
      }
    }
  }

  layout(camera: Vector3): void {
    for (let i = 0; i < this.count; i += 1) {
      const p = i * 3
      const q = i * 12
      const alive = this.life[i]! > 0
      const life = Math.max(0, this.life[i]!)
      this.lifeAttr.fill(life, i * 4, i * 4 + 4)
      if (!alive) {
        this.positions.fill(0, q, q + 12)
        continue
      }
      this.dir.set(this.vel[p]!, this.vel[p + 1]!, this.vel[p + 2]!)
      const length = Math.min(this.dir.length() * 0.028, 0.06)
      this.dir.normalize()
      this.view.set(this.pos[p]! - camera.x, this.pos[p + 1]! - camera.y, this.pos[p + 2]! - camera.z)
      this.side.crossVectors(this.dir, this.view).normalize().multiplyScalar(this.width * (0.5 + life * 0.5))
      const hx = this.pos[p]!
      const hy = this.pos[p + 1]!
      const hz = this.pos[p + 2]!
      const tx = hx - this.dir.x * length
      const ty = hy - this.dir.y * length
      const tz = hz - this.dir.z * length
      this.positions.set(
        [
          hx + this.side.x, hy + this.side.y, hz + this.side.z,
          hx - this.side.x, hy - this.side.y, hz - this.side.z,
          tx + this.side.x * 0.2, ty + this.side.y * 0.2, tz + this.side.z * 0.2,
          tx - this.side.x * 0.2, ty - this.side.y * 0.2, tz - this.side.z * 0.2,
        ],
        q,
      )
    }
    this.geometry.getAttribute("position").needsUpdate = true
    this.geometry.getAttribute("aLife").needsUpdate = true
  }
}

export interface FieldOptions {
  readonly count: number
  readonly size: readonly [number, number]
  readonly speed: readonly [number, number]
  readonly lift: readonly [number, number]
  readonly decay: readonly [number, number]
  readonly gravity: number
  readonly drag: number
  readonly grow: number
}

export class Field {
  readonly geometry = new BufferGeometry()
  private readonly pos: Float32Array
  private readonly vel: Float32Array
  private readonly life: Float32Array
  private readonly size: Float32Array
  private readonly base: Float32Array
  private readonly decay: Float32Array
  private carry = 0

  constructor(private readonly options: FieldOptions) {
    const n = options.count
    this.pos = new Float32Array(n * 3)
    this.vel = new Float32Array(n * 3)
    this.life = new Float32Array(n)
    this.size = new Float32Array(n)
    this.base = new Float32Array(n)
    this.decay = new Float32Array(n)
    this.geometry.setAttribute("position", new BufferAttribute(this.pos, 3))
    this.geometry.setAttribute("aLife", new BufferAttribute(this.life, 1))
    this.geometry.setAttribute("aSize", new BufferAttribute(this.size, 1))
  }

  clear(): void {
    this.life.fill(0)
    this.carry = 0
  }

  step(source: Source, delta: number, rng: Rng): void {
    const o = this.options
    this.carry += source.active ? source.rate * delta : 0
    for (let i = 0; i < o.count; i += 1) {
      const p = i * 3
      if (this.life[i]! > 0) {
        this.vel[p + 1]! += o.gravity * delta
        const drag = Math.exp(-o.drag * delta)
        for (let a = 0; a < 3; a += 1) {
          this.vel[p + a]! *= drag
          this.pos[p + a]! += this.vel[p + a]! * delta
        }
        this.life[i]! -= delta * this.decay[i]!
        this.size[i] = this.base[i]! * (1 + (1 - this.life[i]!) * o.grow)
      } else if (this.carry >= 1) {
        this.carry -= 1
        const angle = rng.range(0, Math.PI * 2)
        const speed = rng.range(o.speed[0], o.speed[1])
        this.pos.set([source.x, source.y, source.z], p)
        this.vel.set([Math.cos(angle) * speed, rng.range(o.lift[0], o.lift[1]), Math.sin(angle) * speed], p)
        this.life[i] = 1
        this.decay[i] = rng.range(o.decay[0], o.decay[1])
        this.base[i] = rng.range(o.size[0], o.size[1])
        this.size[i] = this.base[i]!
      }
    }
    this.geometry.getAttribute("position").needsUpdate = true
    this.geometry.getAttribute("aLife").needsUpdate = true
    this.geometry.getAttribute("aSize").needsUpdate = true
  }
}
