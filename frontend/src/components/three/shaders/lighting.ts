export const LIGHTING = `
vec3 studioEnv(vec3 r) {
  float horizon = smoothstep(-0.25, 0.6, r.y);
  vec3 env = mix(vec3(0.015, 0.016, 0.02), vec3(0.32, 0.34, 0.38), horizon);
  float strip = pow(max(dot(r, normalize(vec3(-0.35, 0.75, 0.55))), 0.0), 40.0);
  float side = pow(max(dot(r, normalize(vec3(0.9, 0.25, -0.2))), 0.0), 24.0);
  return env + vec3(1.0, 0.98, 0.95) * strip * 2.4 + uSignal * side * 0.55;
}

vec3 shadeSurface(vec3 base, vec3 n, vec3 v, float rough, float metal) {
  vec3 l = normalize(vec3(0.42, 0.86, 0.3));
  float ndl = max(dot(n, l), 0.0);
  vec3 h = normalize(l + v);
  float gloss = mix(6.0, 140.0, pow(1.0 - rough, 2.0));
  float spec = pow(max(dot(n, h), 0.0), gloss) * (gloss + 2.0) / 24.0;
  float hemi = 0.5 + 0.5 * n.y;
  vec3 ambient = mix(vec3(0.02, 0.022, 0.028), vec3(0.11, 0.115, 0.13), hemi);
  vec3 fill = vec3(0.16, 0.19, 0.24) * max(dot(n, normalize(vec3(-0.8, 0.2, 0.5))), 0.0);
  vec3 f0 = mix(vec3(0.04), base, metal);
  float nv = max(dot(n, v), 0.0);
  vec3 fresnel = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * (1.0 - rough * 0.8);
  vec3 diffuse = base * (ambient + fill + vec3(1.0, 0.96, 0.9) * ndl * 1.05) * (1.0 - metal);
  vec3 reflected = studioEnv(reflect(-v, n)) * fresnel * mix(1.0, 0.35, rough);
  return diffuse + reflected + f0 * spec * ndl;
}

vec3 finish(vec3 color) {
  color = color * (2.51 * color + 0.03) / (color * (2.43 * color + 0.59) + 0.14);
  return pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
}
`
