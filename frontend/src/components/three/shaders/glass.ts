import { LIGHTING } from "./lighting"
import { NOISE } from "./noise"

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

${NOISE}
${LIGHTING}

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  float nv = max(dot(n, v), 0.0);
  float fresnel = 0.05 + 0.95 * pow(1.0 - nv, 4.2);
  float smudge = fbm(vLocal * vec3(3.0, 1.2, 3.0) + 2.0);
  vec3 reflected = studioEnvRough(reflect(-v, n), 0.03 + smudge * 0.12);
  float diagonal = (vWorld.x + vWorld.y * 0.85 + vWorld.z * 0.4) * 2.2;
  float streak = smoothstep(0.93, 1.0, sin(diagonal)) + smoothstep(0.985, 1.0, sin(diagonal * 2.3 + 1.9)) * 0.6;
  float wipe = valueNoise(vec3(vLocal.x * 4.0 + vLocal.y * 30.0, vLocal.y * 2.0, vLocal.z * 4.0));
  vec3 tint = mix(uBase * 0.35, vec3(0.05, 0.11, 0.12), 0.45);
  vec3 color = tint * (0.6 + 0.4 * smudge) + reflected * fresnel * 1.15;
  color += vec3(0.75, 0.85, 1.0) * streak * (0.1 + 0.25 * fresnel);
  color += vec3(0.5, 0.55, 0.6) * smoothstep(0.62, 0.9, wipe) * 0.035;
  color += uSignal * uGlow * (fresnel + 0.04);
  float alpha = 0.14 + fresnel * 0.62 + streak * 0.09 + smoothstep(0.62, 0.9, wipe) * 0.04;
  alpha = clamp(alpha, 0.0, 0.88) * (1.0 - uDim * 0.7);
  fragColor = vec4(finish(color), alpha);
}
`
