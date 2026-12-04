export const SURFACE_VERTEX = `
precision highp float;
in vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
out vec3 vView;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vView = view.xyz;
  gl_Position = projectionMatrix * view;
}
`

export const SURFACE_FRAGMENT = `
precision highp float;
in vec3 vView;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uFeature;
uniform float uSelect;
uniform float uHatch;
out vec4 fragColor;

float hatch(float coordinate, float spacing) {
  float distanceToLine = abs(fract(coordinate / spacing) - 0.5) * spacing;
  return 1.0 - smoothstep(0.3, 1.0, distanceToLine);
}

void main() {
  vec3 normal = normalize(cross(dFdx(vView), dFdy(vView)));
  float lit = dot(normal, normalize(vec3(0.45, 0.7, 0.55)));
  vec2 diagonal = vec2(gl_FragCoord.x + gl_FragCoord.y, gl_FragCoord.x - gl_FragCoord.y) * 0.7071;
  float shade = smoothstep(0.22, 0.04, lit);
  float deep = smoothstep(-0.45, -0.7, lit);
  float lines = max(hatch(diagonal.x, uHatch) * shade, hatch(diagonal.y, uHatch) * deep);
  vec3 base = mix(uPaper, uInk, 0.22 * uFeature);
  base = mix(base, uAccent, 0.85 * uFeature * uSelect);
  float tone = 0.1 * (1.0 - smoothstep(0.15, 0.8, lit));
  vec3 color = mix(mix(base, uInk, tone), uInk, lines * 0.4);
  fragColor = vec4(color, 1.0);
}
`

export const INK_VERTEX = `
precision highp float;
in vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const INK_FRAGMENT = `
precision highp float;
uniform vec3 uInk;
uniform float uAlpha;
out vec4 fragColor;
void main() {
  fragColor = vec4(uInk, uAlpha);
}
`

export const PLATE_VERTEX = `
precision highp float;
in vec3 position;
in vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const PAD_FRAGMENT = `
precision highp float;
in vec2 vUv;
uniform vec2 uSize;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uSelect;
uniform float uDashed;
out vec4 fragColor;

float roundedBox(vec2 point, vec2 halfSize, float radius) {
  vec2 corner = abs(point) - halfSize + radius;
  return length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - radius;
}

void main() {
  vec2 point = (vUv - 0.5) * uSize;
  float distanceToEdge = roundedBox(point, uSize * 0.5 - 0.06, 0.28);
  float smoothing = fwidth(distanceToEdge);
  float inside = 1.0 - smoothstep(-smoothing, smoothing, distanceToEdge);
  float width = mix(0.035, 0.07, uSelect);
  float edge = 1.0 - smoothstep(width - smoothing, width + smoothing, abs(distanceToEdge + width));
  float dash = mix(1.0, step(0.5, fract((point.x - point.y) * 1.6)), uDashed);
  vec3 line = mix(mix(uPaper, uInk, 0.42), uAccent, uSelect);
  fragColor = vec4(mix(uPaper, line, edge * dash), inside);
}
`

export const RIBBON_FRAGMENT = `
precision highp float;
in vec2 vUv;
uniform vec2 uSize;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uDone;
out vec4 fragColor;

void main() {
  vec2 point = vec2(vUv.x * uSize.x, (vUv.y - 0.5) * uSize.y);
  float period = 0.62;
  float along = fract(point.x / period) * period;
  float arm = abs(along - (period * 0.62 - abs(point.y))) * 0.7071;
  float smoothing = fwidth(arm) + 0.004;
  float chevron = 1.0 - smoothstep(0.035, 0.035 + smoothing, arm);
  float band = 1.0 - smoothstep(uSize.y * 0.36, uSize.y * 0.42, abs(point.y));
  float ends = smoothstep(0.0, 0.3, point.x) * smoothstep(0.0, 0.3, uSize.x - point.x);
  vec3 color = mix(uInk, uAccent, uDone);
  float alpha = chevron * band * ends * mix(0.32, 1.0, uDone);
  fragColor = vec4(color, alpha);
}
`
