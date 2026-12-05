export const PARTICLE_VERTEX = `
in float aLife;
in float aSize;
uniform float uPixel;
out float vLife;

void main() {
  vLife = aLife;
  vec4 view = viewMatrix * modelMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = aSize * uPixel * step(0.001, aLife) / max(-view.z, 0.1);
}
`

export const PARTICLE_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uHot;
uniform vec3 uCool;
in float vLife;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float heat = smoothstep(0.35, 1.0, vLife);
  vec3 color = mix(uCool, uHot * 2.2, heat);
  float alpha = smoothstep(0.5, 0.15, d) * smoothstep(0.0, 0.15, vLife);
  fragColor = vec4(pow(color, vec3(1.0 / 2.2)), alpha);
}
`
