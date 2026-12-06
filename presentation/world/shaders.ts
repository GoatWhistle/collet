import { AdditiveBlending, type Color, DoubleSide, NormalBlending, ShaderMaterial } from "three"

const DISPLAY = "vec3 display(vec3 c) { return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)); }"

export function ribbonMaterial(hot: Color, cool: Color): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    side: DoubleSide,
    uniforms: { uHot: { value: hot }, uCool: { value: cool } },
    vertexShader: `
attribute float aLife;
attribute float aHead;
varying float vLife;
varying float vHead;
void main() {
  vLife = aLife;
  vHead = aHead;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
uniform vec3 uHot;
uniform vec3 uCool;
varying float vLife;
varying float vHead;
${DISPLAY}
void main() {
  float heat = smoothstep(0.2, 1.0, vLife);
  vec3 color = mix(uCool, uHot, heat);
  float alpha = vHead * smoothstep(0.0, 0.25, vLife);
  gl_FragColor = vec4(display(color), alpha);
}`,
  })
}

export function pointMaterial(color: Color, pixel: number, soft: number, opacity: number): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: { uColor: { value: color }, uPixel: { value: pixel }, uSoft: { value: soft }, uOpacity: { value: opacity } },
    vertexShader: `
attribute float aLife;
attribute float aSize;
uniform float uPixel;
varying float vLife;
void main() {
  vLife = aLife;
  vec4 view = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = aSize * uPixel * step(0.001, aLife) / max(-view.z, 0.1);
}`,
    fragmentShader: `
uniform vec3 uColor;
uniform float uSoft;
uniform float uOpacity;
varying float vLife;
${DISPLAY}
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float edge = mix(smoothstep(0.5, 0.42, d), smoothstep(0.5, 0.0, d), uSoft);
  float alpha = edge * uOpacity * smoothstep(0.0, 0.3, vLife) * mix(1.0, smoothstep(1.0, 0.7, vLife), uSoft);
  gl_FragColor = vec4(display(uColor), alpha);
}`,
  })
}

export function glowMaterial(color: Color, additive = false): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: additive ? AdditiveBlending : NormalBlending,
    uniforms: { uColor: { value: color }, uStrength: { value: 0 } },
    vertexShader: `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
uniform vec3 uColor;
uniform float uStrength;
varying vec2 vUv;
${DISPLAY}
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float core = exp(-d * d * 9.0);
  float halo = exp(-d * d * 4.0) * 0.3;
  float alpha = clamp((core + halo) * uStrength, 0.0, 1.0) * smoothstep(1.0, 0.8, d);
  vec3 color = mix(uColor, vec3(1.0, 0.97, 0.9), core * 0.55);
  gl_FragColor = vec4(display(color), alpha);
}`,
  })
}
