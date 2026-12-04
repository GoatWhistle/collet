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
  float minor = gridLine(p, uCell, 1.0) * 0.35;
  float major = gridLine(p, uCell * 5.0, 1.2) * 0.7;
  float d = length(p);
  float fade = 1.0 - smoothstep(uFade * 0.25, uFade, d);
  float ring = smoothstep(0.06, 0.0, abs(d - mod(uTime * 2.2, uFade * 1.4))) * uPulse;
  vec3 color = uLine * max(minor, major) + uSignal * ring * 0.6;
  float alpha = (max(minor, major) * 0.55 + ring * 0.45) * fade;
  fragColor = vec4(pow(color, vec3(1.0 / 2.2)), alpha);
}
`
