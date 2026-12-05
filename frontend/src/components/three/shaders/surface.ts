import { LIGHTING } from "./lighting"
import { NOISE } from "./noise"
import { PATTERNS } from "./patterns"

export const SURFACE_VERTEX = `
out vec3 vWorld;
out vec3 vNormal;
out vec3 vLocal;
out vec3 vFacing;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vLocal = position;
  vFacing = normal;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const SURFACE_FRAGMENT = `
layout(location = 0) out highp vec4 fragColor;
uniform mat4 modelMatrix;
uniform vec3 uBase;
uniform vec3 uAccent;
uniform vec3 uSignal;
uniform vec3 uBackground;
uniform vec3 uHaze;
uniform vec3 uAxis;
uniform float uRough;
uniform float uMetal;
uniform float uKind;
uniform float uScale;
uniform float uSpin;
uniform float uEmissive;
uniform float uDim;
uniform float uGlow;
uniform float uTime;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;
in vec3 vFacing;

${NOISE}
${LIGHTING}
${PATTERNS}

void main() {
  vec3 world = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  float facing = dot(world, v) < 0.0 ? -1.0 : 1.0;
  Finish look = Finish(uBase, normalize(vFacing) * facing, uRough, uMetal, 1.0);
  float bend = length(fwidth(world)) / max(length(fwidth(vWorld)), 0.00001);
  float edge = smoothstep(25.0, 110.0, bend);
  int kind = int(uKind + 0.5);
  if (kind == 1) paintFinish(look, edge);
  else if (kind == 2) castFinish(look);
  else if (kind == 3) brushedFinish(look, edge);
  else if (kind == 4) milledFinish(look, edge);
  else if (kind == 5) ribFinish(look);
  else if (kind == 6) slotFinish(look);
  else if (kind == 7) coatFinish(look, edge);
  else if (kind == 8) knurlFinish(look);
  else if (kind == 9) rubberFinish(look);
  else if (kind == 10) scaleFinish(look, edge);
  vec3 n = normalize(mat3(modelMatrix) * look.n);
  float angle = atan(vLocal.z, vLocal.x) + uTime * uSpin;
  float flutes = 0.55 + 0.45 * smoothstep(-0.2, 0.6, sin(angle * 3.0 + vLocal.y * 30.0));
  look.base *= mix(1.0, flutes, step(0.001, abs(uSpin)));
  vec3 color = shadeOccluded(look.base, n, v, look.rough, look.metal, look.ao);
  color += uBase * uEmissive * (0.92 + 0.08 * sin(uTime * 2.4));
  float rim = pow(1.0 - max(dot(n, v), 0.0), 2.5);
  color += uSignal * (rim * 1.15 + 0.05) * uGlow;
  float grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(color, mix(vec3(grey), uHaze, 0.6), uDim * 0.78);
  fragColor = vec4(finish(color), 1.0);
}
`
