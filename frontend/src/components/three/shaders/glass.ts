import { LIGHTING } from "./lighting"

export const GLASS_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uBase;
uniform vec3 uSignal;
uniform vec3 uBackground;
uniform float uDim;
uniform float uGlow;
uniform float uTime;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;

${LIGHTING}

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  float nv = max(dot(n, v), 0.0);
  float fresnel = 0.06 + 0.94 * pow(1.0 - nv, 4.0);
  vec3 reflected = studioEnv(reflect(-v, n));
  float streak = smoothstep(0.985, 1.0, sin((vWorld.x + vWorld.y) * 3.0 + 1.3));
  vec3 color = uBase * 0.4 + reflected * fresnel + vec3(streak * 0.25);
  color += uSignal * uGlow * fresnel;
  float alpha = clamp(0.1 + fresnel * 0.6 + streak * 0.15, 0.0, 0.85) * (1.0 - uDim * 0.7);
  fragColor = vec4(finish(color), alpha);
}
`
