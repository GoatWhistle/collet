import { LIGHTING } from "./lighting"

export const STOCK_VERTEX = `
uniform sampler2D uHeight;
uniform vec2 uSize;
uniform float uDepth;
uniform float uEdge;
out vec3 vWorld;
out vec2 vUv;
out float vCut;
out float vDeep;

void main() {
  vec2 inner = step(vec2(uEdge), uv) * step(uv, vec2(1.0 - uEdge));
  float inside = inner.x * inner.y;
  vec2 sampleUv = clamp(uv, vec2(uEdge), vec2(1.0 - uEdge));
  vec4 data = texture(uHeight, sampleUv);
  float height = mix(0.0, uDepth + data.r, inside);
  vec3 p = vec3((uv.x - 0.5) * uSize.x, height, (0.5 - uv.y) * uSize.y);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vUv = uv;
  vCut = data.g * inside;
  vDeep = clamp(-data.r / max(uDepth, 0.0001), 0.0, 1.0) * inside;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const STOCK_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uBase;
uniform vec3 uSignal;
uniform vec3 uSpark;
uniform vec3 uBackground;
uniform vec3 uTool;
uniform float uHeat;
uniform float uTime;
in vec3 vWorld;
in vec2 vUv;
in float vCut;
in float vDeep;

${LIGHTING}

void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 v = normalize(cameraPosition - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  float fresh = step(0.001, vCut);
  vec2 q = vUv * vec2(6.2, 4.0);
  float lane = 0.82;
  float dy = mod(q.y, lane) - lane * 0.5;
  float sweep = (q.x - sqrt(max(0.36 - dy * dy, 0.0001))) / 0.045;
  float face = abs(fract(sweep) - 0.5) * 2.0;
  float fade = 1.0 - smoothstep(0.3, 0.9, fwidth(sweep));
  float rings = 0.5 + 0.5 * sin(vCut * 900.0);
  float flat_top = step(0.9, n.y);
  vec3 base = uBase * mix(0.84 + 0.12 * face * fade * flat_top, mix(0.94, 1.12, rings), fresh);
  float rough = mix(0.3 + (face - 0.5) * 0.08 * fade, 0.15, fresh);
  float ao = mix(1.0, 0.5, vDeep * (1.0 - flat_top * 0.55));
  vec3 color = shadeOccluded(base, n, v, rough, 1.0, ao);
  float d = length(vWorld.xz - uTool.xz);
  float heat = exp(-d * d * 900.0) * uHeat;
  color += uSpark * heat * 3.2;
  color += uSpark * exp(-d * d * 160.0) * uHeat * 0.22;
  color += uSignal * exp(-d * d * 60.0) * uHeat * 0.1;
  fragColor = vec4(finish(color), 1.0);
}
`
