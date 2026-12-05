"use client"

import { useThree } from "@react-three/fiber"
import { useEffect, useState } from "react"
import { PerspectiveCamera } from "three"

const WIDE = "(min-width: 48rem)"

export interface HeroFrameProps {
  readonly x: number
  readonly y: number
}

export function HeroFrame({ x, y }: HeroFrameProps) {
  const camera = useThree((state) => state.camera)
  const width = useThree((state) => state.size.width)
  const height = useThree((state) => state.size.height)
  const [wide, setWide] = useState(false)

  useEffect(() => {
    const query = window.matchMedia(WIDE)
    const sync = () => setWide(query.matches)
    sync()
    query.addEventListener("change", sync)
    return () => query.removeEventListener("change", sync)
  }, [])

  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera) || !wide) return
    camera.setViewOffset(width, height, -x * width, y * height, width, height)
    return () => camera.clearViewOffset()
  }, [camera, wide, width, height, x, y])

  return null
}
