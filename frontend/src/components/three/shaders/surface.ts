import { LIGHTING } from "./lighting"

export const SURFACE_VERTEX = `
out vec3 vWorld;
out vec3 vNormal;
out vec3 vLocal;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vLocal = position;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const SURFACE_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uBase;
uniform vec3 uSignal;
uniform vec3 uBackground;
uniform float uRough;
uniform float uMetal;
uniform float uBrushed;
uniform float uSpin;
uniform float uEmissive;
uniform float uDim;
uniform float uGlow;
uniform float uTime;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;

${LIGHTING}

void main() {
  vec3 n = normalize(vNormal);
  vec3 flat_n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  n = normalize(mix(n, flat_n, 0.35));
  vec3 v = normalize(cameraPosition - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  vec3 base = uBase;
  float angle = atan(vLocal.z, vLocal.x) + uTime * uSpin;
  float brushed = mix(1.0, 0.82 + 0.18 * sin(vLocal.y * 900.0 + sin(vLocal.x * 40.0) * 3.0), uBrushed);
  float flutes = mix(1.0, 0.55 + 0.45 * smoothstep(-0.2, 0.6, sin(angle * 3.0 + vLocal.y * 30.0)), step(0.001, abs(uSpin)));
  base *= brushed * flutes;
  vec3 color = shadeSurface(base, n, v, uRough, uMetal);
  color += uBase * uEmissive;
  float rim = pow(1.0 - max(dot(n, v), 0.0), 2.5);
  color += uSignal * (rim * 1.6 + 0.08) * uGlow;
  color = mix(color, uBackground, uDim * 0.82);
  fragColor = vec4(finish(color), 1.0);
}
`
