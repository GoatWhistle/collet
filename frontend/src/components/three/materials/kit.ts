import type { ShaderMaterial } from "three"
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
}

export function createKit(): MaterialKit {
  const tone = createTone()
  return {
    tone,
    paint: surfaceMaterial(tone, "paint", { rough: 0.42, metal: 0.05 }),
    graphite: surfaceMaterial(tone, "graphite", { rough: 0.55, metal: 0.2 }),
    steel: surfaceMaterial(tone, "steel", { rough: 0.28, metal: 1, brushed: true }),
    rubber: surfaceMaterial(tone, "rubber", { rough: 0.8 }),
    aluminum: surfaceMaterial(tone, "aluminum", { rough: 0.22, metal: 1, brushed: true }),
    tool: surfaceMaterial(tone, "steel", { rough: 0.18, metal: 1, spin: 40 }),
    glass: glassMaterial(tone),
    lamp: surfaceMaterial(tone, "signal", { rough: 0.3, emissive: 1.4 }),
    warning: surfaceMaterial(tone, "warning", { rough: 0.4, emissive: 0.4 }),
  }
}

export function disposeKit(kit: MaterialKit): void {
  for (const value of Object.values(kit))
    if (typeof value === "object" && value !== null && "dispose" in value) value.dispose()
}
