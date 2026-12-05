import {
  AdditiveBlending,
  type Color,
  DoubleSide,
  GLSL3,
  type IUniform,
  ShaderMaterial,
} from "three"
import { GLASS_FRAGMENT } from "../shaders/glass"
import { GRID_FRAGMENT, GRID_VERTEX } from "../shaders/grid"
import { PARTICLE_FRAGMENT, PARTICLE_VERTEX } from "../shaders/particles"
import { SURFACE_FRAGMENT, SURFACE_VERTEX } from "../shaders/surface"
import { type SceneTone, scenePalette } from "./palette"
import { sceneTime } from "./time"

export interface Tone {
  readonly dim: IUniform<number>
  readonly glow: IUniform<number>
}

export function createTone(): Tone {
  return { dim: { value: 0 }, glow: { value: 0 } }
}

export interface SurfaceOptions {
  readonly rough?: number
  readonly metal?: number
  readonly brushed?: boolean
  readonly spin?: number
  readonly emissive?: number
}

export function surfaceMaterial(
  tone: Tone,
  color: SceneTone | Color,
  options: SurfaceOptions = {},
): ShaderMaterial {
  const palette = scenePalette()
  const base = typeof color === "string" ? palette[color].clone() : color
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SURFACE_FRAGMENT,
    uniforms: {
      uBase: { value: base },
      uSignal: { value: palette.signal },
      uBackground: { value: palette.background },
      uRough: { value: options.rough ?? 0.5 },
      uMetal: { value: options.metal ?? 0 },
      uBrushed: { value: options.brushed === true ? 1 : 0 },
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
      uDim: tone.dim,
      uGlow: tone.glow,
      uTime: sceneTime,
    },
  })
}

export function gridMaterial(cell: number, fade: number, pulse = 0): ShaderMaterial {
  const palette = scenePalette()
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: GRID_VERTEX,
    fragmentShader: GRID_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uLine: { value: palette.grid },
      uSignal: { value: palette.signal },
      uBackground: { value: palette.background },
      uCell: { value: cell },
      uFade: { value: fade },
      uPulse: { value: pulse },
      uTime: sceneTime,
    },
  })
}

export function particleMaterial(pixel: number): ShaderMaterial {
  const palette = scenePalette()
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: PARTICLE_VERTEX,
    fragmentShader: PARTICLE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uPixel: { value: pixel },
      uHot: { value: palette.spark },
      uCool: { value: palette.aluminum },
    },
  })
}
