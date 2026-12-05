"use client"

import { View } from "@react-three/drei"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { SceneCanvas } from "./scene-canvas"
import { OVERSCAN, ScrollAnchor, useDocumentSlide } from "./scroll-anchor"

const SLIDE_HEIGHT = `calc(100lvh + ${OVERSCAN * 2}px)`

export function GalleryPort() {
  const [host, setHost] = useState<HTMLElement | null>(null)
  const clip = useRef<HTMLDivElement>(null)
  const slide = useRef<HTMLDivElement>(null)
  const mark = useRef(Number.NaN)
  useEffect(() => setHost(document.body), [])
  useDocumentSlide(host, clip, slide, mark)
  if (host === null) return null
  return createPortal(
    <div
      ref={clip}
      className="pointer-events-none absolute top-0 left-0 z-30 w-full overflow-hidden [overflow-anchor:none]"
    >
      <div ref={slide} className="w-full will-change-transform" style={{ height: SLIDE_HEIGHT }}>
        <SceneCanvas camera={{ position: [0, 0, 6] }} fallback={null} passThrough>
          <ScrollAnchor slide={slide} mark={mark} />
          <View.Port />
        </SceneCanvas>
      </div>
    </div>,
    host,
  )
}
