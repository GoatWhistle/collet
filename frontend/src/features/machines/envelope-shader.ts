import { AdditiveBlending, DoubleSide, GLSL3, ShaderMaterial, Vector3 } from "three"
import { scenePalette, sceneTime } from "@/components/three"

const VERTEX = `
out vec3 vBox;
out vec3 vWorld;

void main() {
  vBox = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform vec3 uSignal;
uniform vec3 uSize;
uniform float uTime;
uniform float uReveal;
uniform float uCell;
in vec3 vBox;
in vec3 vWorld;

float middle(vec3 d) {
  return d.x + d.y + d.z - max(d.x, max(d.y, d.z)) - min(d.x, min(d.y, d.z));
}

void main() {
  vec3 p = vBox * uSize;
  vec3 h = uSize * 0.5;
  vec3 d = h - abs(p);
  float rise = vBox.y + 0.5;
  if (rise > uReveal + 0.002) discard;
  float width = 0.006 * max(uSize.x, max(uSize.y, uSize.z)) + 0.004;
  float m = middle(d);
  float edge = 1.0 - smoothstep(width, width + fwidth(m) * 1.5, m);
  vec2 face = d.x < d.y && d.x < d.z ? p.yz : d.y < d.z ? p.xz : p.xy;
  vec2 g = abs(fract(face / uCell - 0.5) - 0.5) / fwidth(face / uCell);
  float grid = (1.0 - min(min(g.x, g.y), 1.0)) * 0.16;
  float scan = fract(rise - uTime * 0.22);
  float band = smoothstep(0.0, 0.035, scan) * (1.0 - smoothstep(0.035, 0.11, scan));
  float lines = 0.5 + 0.5 * sin(vWorld.y * 220.0);
  float front = smoothstep(0.03, 0.0, abs(rise - uReveal)) * step(uReveal, 0.999);
  float alpha = edge * 0.95 + grid + band * 0.32 + lines * 0.035 + 0.035 + front * 0.6;
  vec3 color = uSignal * (0.55 + edge * 0.9 + band * 0.8 + front);
  fragColor = vec4(pow(color, vec3(1.0 / 2.2)), clamp(alpha, 0.0, 1.0));
}
`

export function envelopeMaterial(
  size: readonly [number, number, number],
  cell: number,
): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: {
      uSignal: { value: scenePalette().signal },
      uSize: { value: new Vector3(...size) },
      uTime: sceneTime,
      uReveal: { value: 0 },
      uCell: { value: cell },
    },
  })
}
