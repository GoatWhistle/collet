import { DoubleSide, GLSL3, RawShaderMaterial, Vector2 } from "three"
import type { Palette } from "./palette"
import {
  INK_FRAGMENT,
  INK_VERTEX,
  PAD_FRAGMENT,
  PLATE_VERTEX,
  RIBBON_FRAGMENT,
  SURFACE_FRAGMENT,
  SURFACE_VERTEX,
} from "./shaders"

export interface Level {
  value: number
}

export type Tone = "accent" | "danger"

export interface Kit {
  readonly palette: Palette
  readonly hatch: Level
  readonly body: RawShaderMaterial
  readonly ink: RawShaderMaterial
  readonly faintInk: RawShaderMaterial
}

const FAINT = 0.45
const EDGE_OFFSET = 1

export function surfaceMaterial(
  kit: Pick<Kit, "palette" | "hatch">,
  feature: number,
  select: Level,
  tone: Tone = "accent",
): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: SURFACE_VERTEX,
    fragmentShader: SURFACE_FRAGMENT,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: feature > 0 ? 0 : EDGE_OFFSET,
    polygonOffsetUnits: feature > 0 ? 0 : EDGE_OFFSET,
    uniforms: {
      uPaper: kit.palette.paper,
      uInk: kit.palette.ink,
      uAccent: kit.palette[tone],
      uFeature: { value: feature },
      uSelect: select,
      uHatch: kit.hatch,
    },
  })
}

function inkMaterial(palette: Palette, alpha: number): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: INK_VERTEX,
    fragmentShader: INK_FRAGMENT,
    transparent: alpha < 1,
    uniforms: { uInk: palette.ink, uAlpha: { value: alpha } },
  })
}

export function createKit(palette: Palette): Kit {
  const hatch = { value: 1 }
  return {
    palette,
    hatch,
    body: surfaceMaterial({ palette, hatch }, 0, { value: 0 }),
    ink: inkMaterial(palette, 1),
    faintInk: inkMaterial(palette, FAINT),
  }
}

export function padMaterial(
  palette: Palette,
  size: number,
  select: Level,
  tone: Tone,
): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: PLATE_VERTEX,
    fragmentShader: PAD_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uSize: { value: new Vector2(size, size) },
      uPaper: palette.pad,
      uInk: palette.ink,
      uAccent: palette[tone],
      uSelect: select,
      uDashed: { value: tone === "danger" ? 1 : 0 },
    },
  })
}

export function ribbonMaterial(
  palette: Palette,
  length: number,
  width: number,
  done: Level,
): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: PLATE_VERTEX,
    fragmentShader: RIBBON_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uSize: { value: new Vector2(length, width) },
      uInk: palette.ink,
      uAccent: palette.accent,
      uDone: done,
    },
  })
}
