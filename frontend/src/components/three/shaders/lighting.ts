export const LIGHTING = `
float softBox(vec2 q, vec2 center, vec2 half_size, float blur) {
  vec2 d = abs(q - center) - half_size;
  float outside = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  return 1.0 - smoothstep(-blur, blur, outside);
}

vec3 studioEnvRough(vec3 r, float rough) {
  float blur = mix(0.04, 0.9, rough);
  float energy = 1.0 / (1.0 + blur * 2.2);
  float horizon = smoothstep(-0.35 - blur * 0.4, 0.55 + blur * 0.4, r.y);
  vec3 env = mix(vec3(0.012, 0.013, 0.017) + uBackground * 0.22, vec3(0.2, 0.215, 0.25) + uBackground * 0.45, horizon);
  env += vec3(0.05, 0.055, 0.065) * exp(-abs(r.y) * mix(9.0, 2.5, rough));
  float up = max(r.y, 0.001);
  float overhead = mix(0.4, 1.0, smoothstep(0.05, 0.6, length(r.xz / up)));
  float key = softBox(r.xz / up, vec2(0.1, -0.35), vec2(0.85, 0.5), blur) * step(0.0, r.y) * overhead;
  float left = max(-r.x, 0.001);
  float rim = softBox(r.yz / left, vec2(0.55, -0.3), vec2(0.9, 0.16), blur * 0.8) * step(r.x, 0.0);
  float back = max(-r.z, 0.001);
  float kick = softBox(r.xy / back, vec2(0.9, 0.35), vec2(0.28, 0.4), blur) * step(r.z, 0.0);
  float front = max(r.z, 0.001);
  float fill = softBox(r.xy / front, vec2(-0.7, 0.5), vec2(0.5, 0.7), blur * 1.4) * step(0.0, r.z);
  vec3 light = vec3(1.0, 0.97, 0.93) * key * 2.6;
  light += vec3(0.82, 0.9, 1.0) * rim * 4.2;
  light += mix(vec3(0.8, 0.9, 1.0), uSignal, 0.55) * kick * 0.9;
  light += vec3(0.9, 0.93, 1.0) * fill * 0.9;
  return env + light * energy;
}

vec3 studioEnv(vec3 r) {
  return studioEnvRough(r, 0.22);
}

float ggxLobe(float ndh, float alpha) {
  float a2 = alpha * alpha;
  float d = ndh * ndh * (a2 - 1.0) + 1.0;
  return a2 / (3.14159 * d * d);
}

float smithVisibility(float ndl, float ndv, float alpha) {
  float k = alpha * 0.5 + 0.0001;
  return 0.25 / ((ndl * (1.0 - k) + k) * (ndv * (1.0 - k) + k));
}

vec3 directLight(vec3 base, vec3 f0, vec3 n, vec3 v, vec3 l, vec3 tint, float rough, float metal) {
  float ndl = max(dot(n, l), 0.0);
  float ndv = max(dot(n, v), 0.001);
  vec3 h = normalize(l + v);
  float ndh = max(dot(n, h), 0.0);
  float alpha = max(rough * rough, 0.012);
  vec3 fresnel = f0 + (1.0 - f0) * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  float spec = min(ggxLobe(ndh, alpha) * smithVisibility(ndl, ndv, alpha), 24.0);
  vec3 diffuse = base * (1.0 - metal) * (1.0 - fresnel) * 0.3183;
  return (diffuse + fresnel * spec) * tint * ndl;
}

vec3 shadeOccluded(vec3 base, vec3 n, vec3 v, float roughness, float metal, float ao) {
  float rough = clamp(roughness + min(length(fwidth(n)) * 1.6, 0.45), 0.0, 1.0);
  vec3 f0 = mix(vec3(0.04), base, metal);
  float ndv = max(dot(n, v), 0.0);
  vec3 key = normalize(vec3(0.42, 0.86, 0.3));
  vec3 rim = normalize(vec3(-0.75, 0.35, -0.55));
  vec3 color = directLight(base, f0, n, v, key, vec3(2.55, 2.45, 2.3), rough, metal);
  color += directLight(base, f0, n, v, rim, vec3(0.75, 0.9, 1.15), rough, metal);
  float hemi = 0.5 + 0.5 * n.y;
  vec3 ambient = mix(vec3(0.04, 0.043, 0.052), vec3(0.24, 0.25, 0.275), hemi);
  ambient += vec3(0.1, 0.12, 0.15) * max(dot(n, normalize(vec3(-0.8, 0.2, 0.5))), 0.0);
  ambient += uBackground * 0.12;
  color += base * ambient * (1.0 - metal) * ao;
  vec3 fresnel = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - ndv, 5.0);
  vec3 r = reflect(-v, n);
  vec3 reflected = studioEnvRough(r, rough);
  color += reflected * fresnel * mix(1.0, 0.55, rough * (1.0 - metal)) * ao;
  return color;
}

vec3 shadeSurface(vec3 base, vec3 n, vec3 v, float rough, float metal) {
  return shadeOccluded(base, n, v, rough, metal, 1.0);
}

vec3 finish(vec3 color) {
  color = color * (2.51 * color + 0.03) / (color * (2.43 * color + 0.59) + 0.14);
  return pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
}
`
