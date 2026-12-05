export const NOISE = `
float hash1(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float valueNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(hash1(i), hash1(i + vec3(1.0, 0.0, 0.0)), f.x);
  float b = mix(hash1(i + vec3(0.0, 1.0, 0.0)), hash1(i + vec3(1.0, 1.0, 0.0)), f.x);
  float c = mix(hash1(i + vec3(0.0, 0.0, 1.0)), hash1(i + vec3(1.0, 0.0, 1.0)), f.x);
  float d = mix(hash1(i + vec3(0.0, 1.0, 1.0)), hash1(i + vec3(1.0, 1.0, 1.0)), f.x);
  return mix(mix(a, b, f.y), mix(c, d, f.y), f.z);
}

float fbm(vec3 p) {
  float sum = 0.0;
  float gain = 0.5;
  for (int octave = 0; octave < 3; octave += 1) {
    sum += valueNoise(p) * gain;
    p = p * 2.03 + vec3(7.1, 3.3, 5.7);
    gain *= 0.5;
  }
  return sum / 0.875;
}

float detailFade(vec3 p, float frequency) {
  float footprint = length(fwidth(p)) * frequency;
  return 1.0 - smoothstep(0.25, 0.9, footprint);
}
`
