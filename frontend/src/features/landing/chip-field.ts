import { BufferAttribute, BufferGeometry } from "three"

const GRAVITY = -1.6

export interface Emitter {
  active: boolean
  x: number
  y: number
  z: number
}

export class ChipField {
  readonly geometry = new BufferGeometry()
  private readonly positions: Float32Array
  private readonly velocity: Float32Array
  private readonly life: Float32Array

  constructor(private readonly count: number) {
    this.positions = new Float32Array(count * 3)
    this.velocity = new Float32Array(count * 3)
    this.life = new Float32Array(count)
    const size = new Float32Array(count).map(() => 1.2 + Math.random() * 2.4)
    this.geometry.setAttribute("position", new BufferAttribute(this.positions, 3))
    this.geometry.setAttribute("aLife", new BufferAttribute(this.life, 1))
    this.geometry.setAttribute("aSize", new BufferAttribute(size, 1))
  }

  private spawn(index: number, source: Emitter): void {
    const p = index * 3
    const angle = Math.random() * Math.PI * 2
    const speed = 0.12 + Math.random() * 0.32
    this.positions.set([source.x, source.y, source.z], p)
    this.velocity.set(
      [Math.cos(angle) * speed, 0.25 + Math.random() * 0.5, Math.sin(angle) * speed],
      p,
    )
    this.life[index] = 1
  }

  private move(index: number, delta: number): void {
    const p = index * 3
    const v = this.velocity
    v[p + 1] = (v[p + 1] ?? 0) + GRAVITY * delta
    for (let axis = 0; axis < 3; axis += 1)
      this.positions[p + axis] = (this.positions[p + axis] ?? 0) + (v[p + axis] ?? 0) * delta
    this.life[index] = (this.life[index] ?? 0) - delta * 1.4
  }

  update(source: Emitter, delta: number): void {
    let budget = source.active ? 5 : 0
    for (let index = 0; index < this.count; index += 1) {
      if ((this.life[index] ?? 0) > 0) this.move(index, delta)
      else if (budget > 0) {
        this.spawn(index, source)
        budget -= 1
      }
    }
    this.geometry.getAttribute("position").needsUpdate = true
    this.geometry.getAttribute("aLife").needsUpdate = true
  }
}
