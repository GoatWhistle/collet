import { Color } from "three"

export const SCENE_TOKENS = {
  background: "--scene-background",
  paint: "--scene-paint",
  graphite: "--scene-graphite",
  steel: "--scene-steel",
  aluminum: "--scene-aluminum",
  rubber: "--scene-rubber",
  grid: "--scene-grid",
  cast: "--scene-cast",
  trim: "--scene-trim",
  oxide: "--scene-oxide",
  coating: "--scene-coating",
  brass: "--scene-brass",
  stop: "--scene-stop",
  haze: "--scene-haze",
  signal: "--signal",
  signalInk: "--signal-ink",
  muted: "--muted-foreground",
  ink: "--foreground",
  success: "--success",
  warning: "--warning",
  danger: "--danger",
  spark: "--spark",
} as const

export type SceneTone = keyof typeof SCENE_TOKENS

export type ScenePalette = Record<SceneTone, Color>

function linearOf(canvas: CanvasRenderingContext2D, value: string): Color {
  canvas.clearRect(0, 0, 1, 1)
  canvas.fillStyle = "#000"
  canvas.fillStyle = value
  canvas.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = canvas.getImageData(0, 0, 1, 1).data
  return new Color().setRGB(r / 255, g / 255, b / 255).convertSRGBToLinear()
}

export function sceneDark(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark")
}

let cached: { readonly dark: boolean; readonly palette: ScenePalette } | null = null

export function scenePalette(): ScenePalette {
  const dark = sceneDark()
  if (cached !== null && cached.dark === dark) return cached.palette
  const fallback = new Color(0.5, 0.5, 0.5)
  const entries = Object.keys(SCENE_TOKENS) as SceneTone[]
  if (typeof document === "undefined")
    return Object.fromEntries(entries.map((tone) => [tone, fallback.clone()])) as ScenePalette
  const style = getComputedStyle(document.documentElement)
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  const palette = Object.fromEntries(
    entries.map((tone) => {
      const value = style.getPropertyValue(SCENE_TOKENS[tone]).trim()
      return [tone, canvas === null || value === "" ? fallback.clone() : linearOf(canvas, value)]
    }),
  ) as ScenePalette
  cached = { dark, palette }
  return palette
}
