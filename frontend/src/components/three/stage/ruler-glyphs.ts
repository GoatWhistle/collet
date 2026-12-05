import { useEffect, useState } from "react"
import { CanvasTexture, LinearMipmapLinearFilter } from "three"

const FAMILY = '"Geist Variable", sans-serif'
const SIZE = 96
const cache = new Map<string, Glyph>()
const loading: { promise: Promise<unknown> | null } = { promise: null }

export interface Glyph {
  readonly texture: CanvasTexture
  readonly aspect: number
}

export function useFontReady(): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let live = true
    loading.promise ??= document.fonts.load(`500 ${SIZE}px ${FAMILY}`).catch(() => undefined)
    loading.promise.then(() => {
      if (live) setReady(true)
    })
    return () => {
      live = false
    }
  }, [])
  return ready
}

export function glyphOf(text: string, weight: number): Glyph {
  const key = `${weight}:${text}`
  const known = cache.get(key)
  if (known !== undefined) return known
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")
  const font = `${weight} ${SIZE}px ${FAMILY}`
  if (context !== null) {
    context.font = font
    canvas.width = Math.ceil(context.measureText(text).width + SIZE * 0.3)
    canvas.height = Math.ceil(SIZE * 1.3)
    context.font = font
    context.fillStyle = "#ffffff"
    context.textAlign = "center"
    context.textBaseline = "middle"
    context.fillText(text, canvas.width / 2, canvas.height / 2 + SIZE * 0.05)
  }
  const texture = new CanvasTexture(canvas)
  texture.anisotropy = 8
  texture.minFilter = LinearMipmapLinearFilter
  const glyph = { texture, aspect: canvas.width / Math.max(canvas.height, 1) }
  cache.set(key, glyph)
  return glyph
}
