import { LIGHTING } from "./lighting"

export const METAL_VERTEX = `
in float aKind;
in float aShade;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vLocal;
out vec3 vFace;
out float vKind;
out float vShade;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vLocal = position;
  vFace = normal;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vKind = aKind;
  vShade = aShade;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const METAL_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uBase;
uniform vec3 uRaw;
uniform vec3 uSignal;
uniform vec3 uBackground;
uniform float uDim;
uniform float uGlow;
uniform float uFresh;
uniform float uTime;
uniform float uMirror;
uniform float uSpan;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;
in vec3 vFace;
in float vKind;
in float vShade;

${LIGHTING}

float metalHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float metalNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(metalHash(i), metalHash(i + vec2(1.0, 0.0)), f.x),
    mix(metalHash(i + vec2(0.0, 1.0)), metalHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float metalFbm(vec2 p) {
  float value = 0.0;
  float gain = 0.5;
  for (int i = 0; i < 4; i += 1) {
    value += gain * metalNoise(p);
    p = p * 2.03 + 17.0;
    gain *= 0.5;
  }
  return value;
}

float metalLines(float phase) {
  float wave = 0.5 + 0.5 * sin(phase * 6.2832);
  return mix(0.5, wave, clamp(1.0 - fwidth(phase) * 2.2, 0.0, 1.0));
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 world = vWorld;
  vec3 eye = cameraPosition;
  if (uMirror > 0.5) {
    n.y = -n.y;
    world.y = -world.y;
    eye.y = -eye.y;
  }
  vec3 v = normalize(eye - world);
  if (dot(n, v) < 0.0) n = -n;
  float flatness = abs(normalize(vFace).z);
  float raw = 1.0 - smoothstep(0.25, 0.75, vKind);
  float fresh = smoothstep(1.25, 1.75, vKind);
  vec2 q = vLocal.xy;

  float streak = metalFbm(vec2(q.x * 0.035, q.y * 1.6));
  float blotch = metalFbm(q * 0.09 + 31.0);
  float saw = metalLines(vLocal.z * 0.85 + (q.x + q.y) * 0.11 + metalNoise(q * 0.3) * 0.6);
  vec3 rawBase = uRaw * mix(mix(0.74, 1.06, saw), 0.8 + 0.32 * streak, flatness) * (0.86 + 0.28 * blotch);
  float rawRough = mix(0.68, 0.52, flatness) + blotch * 0.12;

  float pass = 6.0;
  float across = (fract(q.y / pass) - 0.5) * pass;
  float sweepArc = sqrt(max(30.0 - across * across, 0.0));
  float cusp = metalLines((q.x - sweepArc) / 0.62);
  float lane = 0.5 + 0.5 * sin(floor(q.y / pass) * 2.4);
  float wall = metalLines((q.x + q.y) / 0.45);
  float marks = mix(wall, cusp, flatness);
  vec3 cutBase = uBase * (0.9 + 0.1 * marks) * mix(1.0, 0.965 + 0.035 * lane, flatness);
  float cutRough = 0.17 + 0.12 * marks;

  vec3 base = mix(cutBase, rawBase, raw);
  float rough = mix(cutRough, rawRough, raw);
  vec3 color = shadeSurface(base, n, v, rough, 1.0) * vShade;

  float nv = max(dot(n, v), 0.0);
  float rim = pow(1.0 - nv, 2.0);
  float travel = fract(uTime * 0.2 - (q.x + q.y) / (uSpan * 2.0));
  float band = smoothstep(0.0, 0.07, travel) * smoothstep(0.3, 0.07, travel);
  float lit = fresh * uFresh;
  color = mix(color, color * (uSignal * 1.5 + 0.25), lit * 0.35);
  color += uSignal * lit * (0.12 + 0.45 * band + 0.5 * rim);
  color += uSignal * (pow(1.0 - nv, 2.5) * 1.6 + 0.08) * uGlow;
  color = mix(color, uBackground, uDim * 0.82);
  if (uMirror > 0.5) {
    float fade = exp(min(vWorld.y, 0.0) * 1.9) * 0.38 * (1.0 - uDim * 0.6);
    fragColor = vec4(finish(color * 0.85), fade);
  } else {
    fragColor = vec4(finish(color), 1.0);
  }
}
`

export const EDGE_VERTEX = `
in float aKind;
out float vKind;

void main() {
  vKind = aKind;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const EDGE_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uEdge;
uniform vec3 uSignal;
uniform float uDim;
uniform float uFresh;
uniform float uTrace;
in float vKind;

void main() {
  float fresh = max(smoothstep(1.25, 1.75, vKind) * uFresh, uTrace);
  vec3 color = mix(uEdge, uSignal * 1.4, fresh);
  float alpha = mix(0.5, 0.95, fresh) * (1.0 - uDim * 0.75);
  fragColor = vec4(pow(color, vec3(1.0 / 2.2)), alpha);
}
`

export const SHADOW_VERTEX = `
out vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const SHADOW_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform float uStrength;
uniform vec2 uHalf;
in vec2 vUv;

void main() {
  vec2 p = abs(vUv - 0.5) - uHalf;
  float d = length(max(p, 0.0)) + min(max(p.x, p.y), 0.0);
  float shade = 1.0 - smoothstep(-0.02, 0.5 - max(uHalf.x, uHalf.y), d);
  fragColor = vec4(0.0, 0.0, 0.0, shade * shade * uStrength);
}
`
