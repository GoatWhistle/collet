export const POST_VERTEX = `
out vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

export const BRIGHT_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform sampler2D uMap;
uniform float uThreshold;
in vec2 vUv;

void main() {
  vec3 color = texture(uMap, vUv).rgb;
  float peak = max(color.r, max(color.g, color.b));
  float knee = uThreshold * 0.5;
  float soft = clamp(peak - uThreshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 0.0001);
  float gain = max(soft, peak - uThreshold) / max(peak, 0.0001);
  fragColor = vec4(color * gain, 1.0);
}
`

export const BLUR_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform sampler2D uMap;
uniform vec2 uTexel;
uniform float uSpread;
uniform float uGain;
in vec2 vUv;

void main() {
  vec2 o = uTexel * uSpread;
  vec3 sum = texture(uMap, vUv).rgb * 4.0;
  sum += texture(uMap, vUv + vec2(o.x, o.y)).rgb;
  sum += texture(uMap, vUv + vec2(-o.x, o.y)).rgb;
  sum += texture(uMap, vUv + vec2(o.x, -o.y)).rgb;
  sum += texture(uMap, vUv + vec2(-o.x, -o.y)).rgb;
  sum += texture(uMap, vUv + vec2(o.x * 2.0, 0.0)).rgb;
  sum += texture(uMap, vUv + vec2(-o.x * 2.0, 0.0)).rgb;
  sum += texture(uMap, vUv + vec2(0.0, o.y * 2.0)).rgb;
  sum += texture(uMap, vUv + vec2(0.0, -o.y * 2.0)).rgb;
  fragColor = vec4(sum / 12.0 * uGain, 1.0);
}
`

export const COMPOSITE_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uResolution;
uniform float uTime;
uniform float uBloomStrength;
uniform float uVignette;
uniform float uGrain;
uniform float uFringe;
in vec2 vUv;

float grainHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 c = vUv - 0.5;
  float r2 = dot(c, c);
  vec2 shift = c * r2 * uFringe;
  vec4 mid = texture(uScene, vUv);
  vec3 color = vec3(texture(uScene, vUv - shift).r, mid.g, texture(uScene, vUv + shift).b);
  vec3 bloom = texture(uBloom, vUv).rgb * uBloomStrength;
  color += bloom;
  float alpha = clamp(mid.a + dot(bloom, vec3(0.4)), 0.0, 1.0);
  float shade = smoothstep(0.12, 0.5, r2) * uVignette;
  color *= 1.0 - shade;
  alpha += (1.0 - alpha) * shade;
  float grain = grainHash(vUv * uResolution + fract(uTime) * 91.7) - 0.5;
  color += grain * uGrain * (0.25 + 0.75 * alpha);
  fragColor = vec4(clamp(color, 0.0, 1.0), alpha);
}
`
