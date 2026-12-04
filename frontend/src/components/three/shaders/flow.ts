export const FLOW_VERTEX = `
in vec2 aTrack;
out vec2 vTrack;
out vec3 vWorld;

void main() {
  vTrack = aTrack;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const FLOW_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uSignal;
uniform vec3 uWarning;
uniform float uTime;
uniform float uLength;
uniform float uFocus;
uniform float uFocusOn;
uniform float uBlockedFrom;
in vec2 vTrack;
in vec3 vWorld;

void main() {
  float along = vTrack.x;
  float across = vTrack.y - 0.5;
  float side = abs(across);
  float chevron = fract((along - side * 1.4) * 1.25 - uTime * 0.45);
  float mark = smoothstep(0.0, 0.06, chevron) * smoothstep(0.22, 0.12, chevron) * step(side, 0.34);
  float rail = smoothstep(0.5, 0.46, side) * smoothstep(0.4, 0.44, side);
  float ends = smoothstep(0.0, 2.0, along) * smoothstep(uLength, uLength - 2.0, along);
  float near = exp(-pow(along - uFocus, 2.0) * 0.35);
  float lit = mix(1.0, 0.25 + near * 1.6, uFocusOn);
  float blocked = step(uBlockedFrom, along);
  vec3 color = mix(uSignal, uWarning, blocked);
  float alpha = (mark * mix(0.95, 0.12, blocked) + rail * 0.55) * ends * lit;
  fragColor = vec4(pow(color, vec3(1.0 / 2.2)) * alpha, alpha);
}
`
