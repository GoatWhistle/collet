import { NOISE } from "./noise"

export const SCREEN_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uSignal;
uniform vec3 uWarning;
uniform vec3 uBackground;
uniform vec3 uHaze;
uniform float uDim;
uniform float uGlow;
uniform float uTime;
uniform float uPhase;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;

${NOISE}

float bar(vec2 p, vec2 low, vec2 high) {
  vec2 inside = step(low, p) * step(p, high);
  return inside.x * inside.y;
}

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return 1.0 - smoothstep(0.045, 0.085, length(pa - ba * h));
}

float digit(vec2 p, float value) {
  int d = int(mod(value, 10.0));
  int mask = d == 0 ? 119 : d == 1 ? 36 : d == 2 ? 93 : d == 3 ? 109 : d == 4 ? 46
    : d == 5 ? 107 : d == 6 ? 123 : d == 7 ? 37 : d == 8 ? 127 : 111;
  float lit = 0.0;
  if ((mask & 1) != 0) lit += segment(p, vec2(0.2, 0.9), vec2(0.8, 0.9));
  if ((mask & 2) != 0) lit += segment(p, vec2(0.15, 0.85), vec2(0.15, 0.55));
  if ((mask & 4) != 0) lit += segment(p, vec2(0.85, 0.85), vec2(0.85, 0.55));
  if ((mask & 8) != 0) lit += segment(p, vec2(0.2, 0.5), vec2(0.8, 0.5));
  if ((mask & 16) != 0) lit += segment(p, vec2(0.15, 0.45), vec2(0.15, 0.15));
  if ((mask & 32) != 0) lit += segment(p, vec2(0.85, 0.45), vec2(0.85, 0.15));
  if ((mask & 64) != 0) lit += segment(p, vec2(0.2, 0.1), vec2(0.8, 0.1));
  return min(lit, 1.0);
}

float readout(vec2 p, float value) {
  float cells = 6.0;
  float cell = floor(p.x * cells);
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 0.0;
  vec2 local = vec2(fract(p.x * cells), p.y);
  float scale = pow(10.0, cells - 1.0 - cell);
  float dot_mark = step(2.5, cell) * step(cell, 3.5) * bar(local, vec2(0.0, 0.02), vec2(0.1, 0.14));
  return digit((local - vec2(0.12, 0.0)) / vec2(0.88, 1.0), floor(value / scale)) + dot_mark;
}

void main() {
  vec2 uv = vLocal.xy + 0.5;
  float t = uTime + uPhase * 7.0;
  float lit = 0.0;
  float hot = 0.0;
  lit += bar(uv, vec2(0.04, 0.9), vec2(0.96, 0.955)) * 0.45;
  lit += bar(uv, vec2(0.05, 0.905), vec2(0.05 + 0.3 * fract(t * 0.07), 0.95)) * 0.5;
  for (int row = 0; row < 3; row += 1) {
    float y = 0.7 - float(row) * 0.17;
    float value = abs(sin(t * (0.21 + float(row) * 0.13) + float(row) * 2.1)) * 480000.0 + 1200.0;
    lit += readout((uv - vec2(0.14, y)) / vec2(0.36, 0.13), value);
    lit += bar(uv, vec2(0.05, y + 0.02), vec2(0.1, y + 0.11)) * 0.7;
  }
  vec2 plot = (uv - vec2(0.56, 0.36)) / vec2(0.4, 0.5);
  float frame = bar(plot, vec2(0.0), vec2(1.0)) - bar(plot, vec2(0.015, 0.02), vec2(0.985, 0.98));
  lit += max(frame, 0.0) * 0.5;
  vec2 grid = abs(fract(plot * vec2(6.0, 5.0)) - 0.5);
  lit += step(0.47, max(grid.x, grid.y)) * bar(plot, vec2(0.0), vec2(1.0)) * 0.14;
  for (int k = 0; k < 14; k += 1) {
    float s = t * 0.6 - float(k) * 0.045;
    vec2 at = vec2(0.5 + 0.38 * sin(s * 1.7), 0.5 + 0.36 * sin(s * 2.3 + 0.9));
    float glow = exp(-dot(plot - at, plot - at) * 900.0) * (1.0 - float(k) / 14.0);
    lit += glow * bar(plot, vec2(0.0), vec2(1.0));
    hot += glow * step(float(k), 0.5);
  }
  for (int k = 0; k < 5; k += 1) {
    float x0 = 0.05 + float(k) * 0.095;
    float level = 0.04 + 0.2 * (0.5 + 0.5 * sin(t * (0.7 + float(k) * 0.31) + float(k)));
    lit += bar(uv, vec2(x0, 0.05), vec2(x0 + 0.06, 0.05 + level)) * 0.75;
  }
  float blink = step(0.5, fract(t * 0.8));
  hot += bar(uv, vec2(0.86, 0.905), vec2(0.95, 0.95)) * blink;
  float line = 0.82 + 0.18 * sin(uv.y * 190.0);
  float edge = smoothstep(0.0, 0.05, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
  vec3 color = uSignal * (0.035 + lit * 1.5) + uWarning * hot * 1.8;
  color *= line * (0.6 + 0.4 * edge) * (1.0 + uGlow * 0.6);
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  float sheen = pow(1.0 - abs(dot(n, v)), 3.0);
  color += vec3(0.5, 0.56, 0.62) * sheen * 0.35;
  float grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(color, mix(vec3(grey), uHaze, 0.6), uDim * 0.78);
  color = color * (2.51 * color + 0.03) / (color * (2.43 * color + 0.59) + 0.14);
  fragColor = vec4(pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}
`
