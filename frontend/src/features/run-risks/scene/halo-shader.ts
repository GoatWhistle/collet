export const HALO_VERTEX = `
out vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const HALO_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uColor;
uniform float uHeat;
uniform float uLive;
uniform float uFocus;
uniform float uDim;
uniform float uTime;
uniform float uPhase;
in vec2 vUv;

float band(float r, float at, float width) {
  return smoothstep(width, 0.0, abs(r - at));
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float rate = mix(0.22, 0.9, uHeat);
  float beat = 0.72 + 0.28 * sin(uTime * mix(1.4, 4.2, uHeat) + uPhase * 6.2831);
  float wave = fract(uTime * rate + uPhase);
  float ripple = band(r, mix(0.55, 0.97, wave), 0.06) * (1.0 - wave) * uLive;
  float ring = band(r, 0.7, 0.025) + band(r, 0.7, 0.12) * 0.45;
  float core = exp(-pow(r / 0.7, 2.0) * 2.0) * mix(0.28, 0.65, uHeat);
  float ticks = step(0.86, fract(atan(p.y, p.x) / 6.2831 * 48.0)) * band(r, 0.8, 0.03) * 0.7;
  float strength = mix(0.85, 1.4, uHeat) * mix(0.75, 1.3, uFocus) * (1.0 - uDim * 0.7);
  float alpha = (ring * beat + ripple * 0.7 + core * beat + ticks * uFocus) * strength;
  alpha *= smoothstep(1.0, 0.9, r);
  fragColor = vec4(pow(uColor, vec3(1.0 / 2.2)), clamp(alpha, 0.0, 1.0));
}
`
