import { AdditiveBlending, GLSL3, ShaderMaterial } from "three"
import { FLOW_FRAGMENT, FLOW_VERTEX } from "../shaders/flow"
import { scenePalette } from "./palette"
import { sceneTime } from "./time"

export function flowMaterial(length: number, blockedFrom: number): ShaderMaterial {
  const palette = scenePalette()
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: FLOW_VERTEX,
    fragmentShader: FLOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uSignal: { value: palette.signal },
      uWarning: { value: palette.warning },
      uTime: sceneTime,
      uLength: { value: length },
      uFocus: { value: 0 },
      uFocusOn: { value: 0 },
      uBlockedFrom: { value: blockedFrom },
    },
  })
}
