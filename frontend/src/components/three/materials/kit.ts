import type { ShaderMaterial } from "three"
import { screenMaterial } from "./effects"
import { createTone, glassMaterial, surfaceMaterial, type Tone } from "./surfaces"

export interface MaterialKit {
  readonly tone: Tone
  readonly paint: ShaderMaterial
  readonly graphite: ShaderMaterial
  readonly steel: ShaderMaterial
  readonly rubber: ShaderMaterial
  readonly aluminum: ShaderMaterial
  readonly tool: ShaderMaterial
  readonly glass: ShaderMaterial
  readonly lamp: ShaderMaterial
  readonly warning: ShaderMaterial
  readonly cast: ShaderMaterial
  readonly trim: ShaderMaterial
  readonly oxide: ShaderMaterial
  readonly ground: ShaderMaterial
  readonly table: ShaderMaterial
  readonly bellows: ShaderMaterial
  readonly ribbed: ShaderMaterial
  readonly knurl: ShaderMaterial
  readonly coated: ShaderMaterial
  readonly brass: ShaderMaterial
  readonly chrome: ShaderMaterial
  readonly stop: ShaderMaterial
  readonly go: ShaderMaterial
  readonly light: ShaderMaterial
  readonly scale: ShaderMaterial
  readonly screen: ShaderMaterial
}

export function createKit(): MaterialKit {
  const tone = createTone()
  return {
    tone,
    paint: surfaceMaterial(tone, "paint", { rough: 0.42, metal: 0.05, kind: "paint" }),
    graphite: surfaceMaterial(tone, "graphite", { rough: 0.55, metal: 0.2, kind: "paint" }),
    steel: surfaceMaterial(tone, "steel", { rough: 0.28, metal: 1, kind: "brushed" }),
    rubber: surfaceMaterial(tone, "rubber", { rough: 0.8, kind: "rubber" }),
    aluminum: surfaceMaterial(tone, "aluminum", { rough: 0.24, metal: 1, kind: "milled" }),
    tool: surfaceMaterial(tone, "steel", { rough: 0.18, metal: 1, spin: 40 }),
    glass: glassMaterial(tone),
    lamp: surfaceMaterial(tone, "signal", { rough: 0.3, emissive: 0.9 }),
    warning: surfaceMaterial(tone, "warning", { rough: 0.4, emissive: 0.7 }),
    cast: surfaceMaterial(tone, "cast", { rough: 0.72, metal: 0.35, kind: "cast" }),
    trim: surfaceMaterial(tone, "trim", { rough: 0.48, metal: 0.1, kind: "paint" }),
    oxide: surfaceMaterial(tone, "oxide", { rough: 0.36, metal: 0.85, kind: "brushed" }),
    ground: surfaceMaterial(tone, "steel", { rough: 0.16, metal: 1, kind: "brushed", scale: 2 }),
    table: surfaceMaterial(tone, "steel", { rough: 0.3, metal: 1, kind: "slots", scale: 7 }),
    bellows: surfaceMaterial(tone, "rubber", {
      rough: 0.7,
      kind: "ribs",
      scale: 34,
      axis: [1, 0, 0],
    }),
    ribbed: surfaceMaterial(tone, "rubber", { rough: 0.7, kind: "ribs", scale: 34 }),
    knurl: surfaceMaterial(tone, "steel", { rough: 0.34, metal: 1, kind: "knurl", scale: 28 }),
    coated: surfaceMaterial(tone, "coating", {
      rough: 0.22,
      metal: 1,
      kind: "coat",
      accent: "coating",
    }),
    brass: surfaceMaterial(tone, "brass", { rough: 0.3, metal: 1, kind: "brushed" }),
    chrome: surfaceMaterial(tone, "aluminum", { rough: 0.06, metal: 1 }),
    stop: surfaceMaterial(tone, "stop", { rough: 0.35, emissive: 0.25 }),
    go: surfaceMaterial(tone, "success", { rough: 0.35, emissive: 0.8 }),
    scale: surfaceMaterial(tone, "steel", {
      rough: 0.3,
      metal: 1,
      kind: "scale",
      scale: 40,
      axis: [1, 0, 0],
    }),
    light: surfaceMaterial(tone, "aluminum", { rough: 0.4, emissive: 1.1 }),
    screen: screenMaterial(tone, Math.random()),
  }
}

export function disposeKit(kit: MaterialKit): void {
  for (const value of Object.values(kit))
    if (typeof value === "object" && value !== null && "dispose" in value) value.dispose()
}
