import { AdditiveBlending, GLSL3, ShaderMaterial, Vector2 } from "three"
import { GRID_FRAGMENT, GRID_VERTEX, SHADOW_FRAGMENT } from "../shaders/grid"
import { PARTICLE_FRAGMENT, PARTICLE_VERTEX } from "../shaders/particles"
import { SCREEN_FRAGMENT } from "../shaders/screen"
import { SURFACE_VERTEX } from "../shaders/surface"
import { scenePalette } from "./palette"
import type { Tone } from "./surfaces"
import { sceneTime } from "./time"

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
      uHaze: { value: palette.haze },
      uCell: { value: cell },
      uFade: { value: fade },
      uPulse: { value: pulse },
      uTime: sceneTime,
    },
  })
}

export function shadowMaterial(
  half: readonly [number, number],
  soft: number,
  strength = 0.75,
): ShaderMaterial {
  const palette = scenePalette()
  const light = palette.background.g > 0.5
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SHADOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uHalf: { value: new Vector2(half[0], half[1]) },
      uSoft: { value: soft },
      uStrength: { value: strength * (light ? 0.32 : 1) },
      uTint: { value: light ? palette.graphite : palette.background.clone().multiplyScalar(0) },
    },
  })
}

export function screenMaterial(tone: Tone, phase = 0): ShaderMaterial {
  const palette = scenePalette()
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SCREEN_FRAGMENT,
    uniforms: {
      uSignal: { value: palette.signal },
      uWarning: { value: palette.warning },
      uBackground: { value: palette.background },
      uHaze: { value: palette.haze },
      uPhase: { value: phase },
      uDim: tone.dim,
      uGlow: tone.glow,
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
