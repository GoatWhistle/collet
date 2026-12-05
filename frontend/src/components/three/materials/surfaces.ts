import { type Color, DoubleSide, GLSL3, type IUniform, ShaderMaterial, Vector3 } from "three"
import { GLASS_FRAGMENT } from "../shaders/glass"
import { SURFACE_FRAGMENT, SURFACE_VERTEX } from "../shaders/surface"
import { type SceneTone, scenePalette } from "./palette"
import { sceneTime } from "./time"

export { gridMaterial, particleMaterial, screenMaterial, shadowMaterial } from "./effects"

export interface Tone {
  readonly dim: IUniform<number>
  readonly glow: IUniform<number>
}

export function createTone(): Tone {
  return { dim: { value: 0 }, glow: { value: 0 } }
}

export const SURFACE_KINDS = {
  plain: 0,
  paint: 1,
  cast: 2,
  brushed: 3,
  milled: 4,
  ribs: 5,
  slots: 6,
  coat: 7,
  knurl: 8,
  rubber: 9,
  scale: 10,
} as const

export type SurfaceKind = keyof typeof SURFACE_KINDS

export interface SurfaceOptions {
  readonly rough?: number
  readonly metal?: number
  readonly brushed?: boolean
  readonly spin?: number
  readonly emissive?: number
  readonly kind?: SurfaceKind
  readonly scale?: number
  readonly axis?: readonly [number, number, number]
  readonly accent?: SceneTone | Color
}

export function surfaceMaterial(
  tone: Tone,
  color: SceneTone | Color,
  options: SurfaceOptions = {},
): ShaderMaterial {
  const palette = scenePalette()
  const base = typeof color === "string" ? palette[color].clone() : color
  const accent =
    typeof options.accent === "string" ? palette[options.accent] : (options.accent ?? base)
  const kind = options.kind ?? (options.brushed === true ? "brushed" : "plain")
  const [ax, ay, az] = options.axis ?? [0, 1, 0]
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SURFACE_FRAGMENT,
    uniforms: {
      uBase: { value: base },
      uAccent: { value: accent },
      uSignal: { value: palette.signal },
      uBackground: { value: palette.background },
      uHaze: { value: palette.haze },
      uAxis: { value: new Vector3(ax, ay, az) },
      uRough: { value: options.rough ?? 0.5 },
      uMetal: { value: options.metal ?? 0 },
      uKind: { value: SURFACE_KINDS[kind] },
      uScale: { value: options.scale ?? 1 },
      uSpin: { value: options.spin ?? 0 },
      uEmissive: { value: options.emissive ?? 0 },
      uDim: tone.dim,
      uGlow: tone.glow,
      uTime: sceneTime,
    },
  })
}

export function glassMaterial(tone: Tone): ShaderMaterial {
  const palette = scenePalette()
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: SURFACE_VERTEX,
    fragmentShader: GLASS_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uBase: { value: palette.graphite },
      uSignal: { value: palette.signal },
      uBackground: { value: palette.background },
      uHaze: { value: palette.haze },
      uDim: tone.dim,
      uGlow: tone.glow,
      uTime: sceneTime,
    },
  })
}
