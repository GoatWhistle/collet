export const GRID_VERTEX = `
out vec3 vWorld;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const GRID_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uLine;
uniform vec3 uSignal;
uniform vec3 uBackground;
uniform float uCell;
uniform float uFade;
uniform float uTime;
uniform float uPulse;
in vec3 vWorld;

float gridLine(vec2 p, float cell, float width) {
  vec2 g = abs(fract(p / cell - 0.5) - 0.5) / fwidth(p / cell);
  return 1.0 - min(min(g.x, g.y) / width, 1.0);
}

void main() {
  vec2 p = vWorld.xz;
  vec3 v = normalize(cameraPosition - vWorld);
  float minor = gridLine(p, uCell, 1.0) * 0.3;
  float major = gridLine(p, uCell * 5.0, 1.25) * 0.72;
  float d = length(p);
  float fade = 1.0 - smoothstep(uFade * 0.2, uFade, d);
  float ring = smoothstep(0.07, 0.0, abs(d - mod(uTime * 2.2, uFade * 1.4))) * uPulse;
  vec3 r = reflect(-v, vec3(0.0, 1.0, 0.0));
  float graze = pow(1.0 - max(v.y, 0.0), 4.0);
  float sky = smoothstep(0.0, 0.5, r.y);
  float box = smoothstep(0.75, 0.2, length(r.xz / max(r.y, 0.001) - vec2(0.15, 0.25)) * 0.55);
  float gloss = (0.03 + 0.3 * graze) * (0.08 * sky + box * 0.9) * fade;
  float pool = exp(-d * d / (uFade * uFade * 0.06));
  float lines = max(minor, major);
  float lineAlpha = lines * 0.55 * fade;
  float ringAlpha = ring * 0.45 * fade;
  float poolAlpha = pool * 0.085 * fade;
  float glossAlpha = gloss * 0.6;
  vec3 pre = pow(uLine, vec3(1.0 / 2.2)) * lineAlpha + pow(uSignal, vec3(1.0 / 2.2)) * ringAlpha;
  float dark = 1.0 - step(0.5, uBackground.g);
  glossAlpha *= dark;
  poolAlpha *= dark;
  pre += vec3(0.72, 0.78, 0.88) * (glossAlpha + poolAlpha);
  float alpha = clamp(lineAlpha + ringAlpha + glossAlpha + poolAlpha, 0.0, 1.0);
  fragColor = vec4(pre / max(alpha, 0.0001), alpha);
}
`

export const SHADOW_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec2 uHalf;
uniform float uSoft;
uniform float uStrength;
uniform vec3 uTint;
in vec3 vLocal;

void main() {
  vec2 d = abs(vLocal.xy) - uHalf;
  float outside = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  float core = 1.0 - smoothstep(-uSoft * 0.35, uSoft, outside);
  float contact = 1.0 - smoothstep(-uSoft * 0.1, uSoft * 0.22, outside);
  float alpha = (core * core * 0.6 + contact * 0.4) * uStrength;
  fragColor = vec4(pow(uTint, vec3(1.0 / 2.2)), alpha);
}
`
