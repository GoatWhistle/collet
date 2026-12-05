import { GLSL3, type IUniform, ShaderMaterial } from "three"
import {
  EDGE_FRAGMENT,
  EDGE_VERTEX,
  METAL_FRAGMENT,
  METAL_VERTEX,
  SHADOW_FRAGMENT,
  SHADOW_VERTEX,
} from "../shaders/metal"
import { scenePalette } from "./palette"
import { sceneTime } from "./time"

export interface StageTone {
  readonly dim: IUniform<number>
  readonly glow: IUniform<number>
  readonly fresh: IUniform<number>
  readonly trace: IUniform<number>
}

export function createStageTone(): StageTone {
  return { dim: { value: 0 }, glow: { value: 0 }, fresh: { value: 0 }, trace: { value: 0 } }
}

export function metalMaterial(tone: StageTone, span: number, mirror = false): ShaderMaterial {
  const palette = scenePalette()
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: METAL_VERTEX,
    fragmentShader: METAL_FRAGMENT,
    transparent: mirror,
    depthWrite: !mirror,
    uniforms: {
      uBase: { value: palette.aluminum },
      uRaw: { value: palette.aluminum.clone().multiply(palette.steel).multiplyScalar(0.62) },
      uSignal: { value: palette.signal },
      uBackground: { value: palette.background },
      uDim: tone.dim,
      uGlow: tone.glow,
      uFresh: tone.fresh,
      uTime: sceneTime,
      uMirror: { value: mirror ? 1 : 0 },
      uSpan: { value: span },
    },
  })
}

export function edgeMaterial(tone: StageTone): ShaderMaterial {
  const palette = scenePalette()
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: EDGE_VERTEX,
    fragmentShader: EDGE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uEdge: { value: palette.background },
      uSignal: { value: palette.signal },
      uDim: tone.dim,
      uFresh: tone.fresh,
      uTrace: tone.trace,
    },
  })
}

export function shadowMaterial(halfX: number, halfY: number, strength = 0.6): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: SHADOW_VERTEX,
    fragmentShader: SHADOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uStrength: { value: strength },
      uHalf: { value: [halfX, halfY] },
    },
  })
}
