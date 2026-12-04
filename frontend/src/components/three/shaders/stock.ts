import { LIGHTING } from "./lighting"

export const STOCK_VERTEX = `
uniform sampler2D uHeight;
uniform vec2 uSize;
uniform float uDepth;
uniform float uEdge;
out vec3 vWorld;
out vec2 vUv;
out float vCut;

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

${LIGHTING}

void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 v = normalize(cameraPosition - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  float marks = 0.5 + 0.5 * sin(vCut * 900.0);
  float fresh = step(0.001, vCut);
  vec3 base = uBase * mix(0.82, mix(0.95, 1.12, marks), fresh);
  float rough = mix(0.42, 0.16, fresh);
  vec3 color = shadeSurface(base, n, v, rough, 1.0);
  float d = length(vWorld.xz - uTool.xz);
  float heat = exp(-d * d * 900.0) * uHeat;
  color += uSpark * heat * 2.5;
  color += uSignal * exp(-d * d * 120.0) * uHeat * 0.12;
  fragColor = vec4(finish(color), 1.0);
}
`
