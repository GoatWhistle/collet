import {
  DataTexture,
  FloatType,
  GLSL3,
  LinearFilter,
  RGFormat,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three"
import { scenePalette, sceneTime } from "@/components/three"
import { STOCK_FRAGMENT, STOCK_VERTEX } from "@/components/three/shaders/stock"

export const STOCK_MM = { x: 85, y: 55, z: 25 } as const
export const GRID = { x: 200, y: 130 } as const

export class Stock {
  readonly data = new Float32Array(GRID.x * GRID.y * 2)
  readonly texture: DataTexture
  readonly material: ShaderMaterial
  private dirty = false

  constructor(scale: number) {
    this.texture = new DataTexture(this.data, GRID.x, GRID.y, RGFormat, FloatType)
    this.texture.magFilter = LinearFilter
    this.texture.minFilter = LinearFilter
    this.reset()
    const palette = scenePalette()
    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: STOCK_VERTEX,
      fragmentShader: STOCK_FRAGMENT,
      uniforms: {
        uHeight: { value: this.texture },
        uSize: { value: new Vector2(STOCK_MM.x * scale, STOCK_MM.y * scale) },
        uDepth: { value: STOCK_MM.z * scale },
        uEdge: { value: 1.5 / GRID.x },
        uBase: { value: palette.aluminum },
        uSignal: { value: palette.signal },
        uSpark: { value: palette.spark },
        uBackground: { value: palette.background },
        uTool: { value: new Vector3() },
        uHeat: { value: 0 },
        uTime: sceneTime,
      },
    })
    this.scaleUnits = scale
  }

  private readonly scaleUnits: number

  reset(): void {
    this.data.fill(0)
    this.dirty = true
  }

  restore(rate: number): boolean {
    let moving = false
    for (let index = 0; index < this.data.length; index += 2) {
      const value = this.data[index] ?? 0
      if (value < -1e-5) {
        this.data[index] = value * (1 - rate)
        moving = true
      } else this.data[index] = 0
      this.data[index + 1] = 0
    }
    this.dirty = true
    return moving
  }

  cut(xMm: number, yMm: number, zMm: number, radiusMm: number, phase: number): void {
    const depth = zMm * this.scaleUnits
    const cx = ((xMm / STOCK_MM.x + 0.5) * (GRID.x - 1)) | 0
    const cy = ((yMm / STOCK_MM.y + 0.5) * (GRID.y - 1)) | 0
    const rx = Math.ceil((radiusMm / STOCK_MM.x) * GRID.x)
    const ry = Math.ceil((radiusMm / STOCK_MM.y) * GRID.y)
    for (let j = Math.max(0, cy - ry); j <= Math.min(GRID.y - 1, cy + ry); j += 1)
      for (let i = Math.max(0, cx - rx); i <= Math.min(GRID.x - 1, cx + rx); i += 1) {
        const px = (i / (GRID.x - 1) - 0.5) * STOCK_MM.x
        const py = (j / (GRID.y - 1) - 0.5) * STOCK_MM.y
        if ((px - xMm) ** 2 + (py - yMm) ** 2 > radiusMm * radiusMm) continue
        const index = (j * GRID.x + i) * 2
        if ((this.data[index] ?? 0) > depth) {
          this.data[index] = depth
          this.data[index + 1] = phase
          this.dirty = true
        }
      }
  }

  flush(): void {
    if (!this.dirty) return
    this.texture.needsUpdate = true
    this.dirty = false
  }

  dispose(): void {
    this.texture.dispose()
    this.material.dispose()
  }
}
