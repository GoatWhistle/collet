import { AdditiveBlending, type Color, GLSL3, ShaderMaterial } from "three"
import { sceneTime } from "@/components/three"
import { HALO_FRAGMENT, HALO_VERTEX } from "./halo-shader"

export interface HaloOptions {
  readonly color: Color
  readonly heat: number
  readonly live: boolean
  readonly phase: number
}

export function haloMaterial({ color, heat, live, phase }: HaloOptions): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: HALO_VERTEX,
    fragmentShader: HALO_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uColor: { value: color },
      uHeat: { value: heat },
      uLive: { value: live ? 1 : 0 },
      uFocus: { value: 0 },
      uDim: { value: 0 },
      uPhase: { value: phase },
      uTime: sceneTime,
    },
  })
}
