"use client"

import { useFrame } from "@react-three/fiber"
import { type RefObject, useLayoutEffect } from "react"

export const OVERSCAN = 160

function placeSlide(node: HTMLElement, mark: RefObject<number>): void {
  const y = window.scrollY - OVERSCAN
  if (y === mark.current) return
  mark.current = y
  node.style.transform = `translate3d(0, ${y}px, 0)`
}

export function useDocumentSlide(
  host: HTMLElement | null,
  clip: RefObject<HTMLDivElement | null>,
  slide: RefObject<HTMLDivElement | null>,
  mark: RefObject<number>,
): void {
  useLayoutEffect(() => {
    const box = clip.current
    const node = slide.current
    if (host === null || box === null || node === null) return
    const fit = () => {
      box.style.height = `${host.offsetHeight}px`
    }
    const place = () => placeSlide(node, mark)
    fit()
    place()
    const observer = new ResizeObserver(fit)
    observer.observe(host)
    window.addEventListener("scroll", place, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", place)
    }
  }, [host, clip, slide, mark])
}

export interface ScrollAnchorProps {
  readonly slide: RefObject<HTMLDivElement | null>
  readonly mark: RefObject<number>
}

export function ScrollAnchor({ slide, mark }: ScrollAnchorProps) {
  useFrame(({ gl }) => {
    const node = slide.current
    if (node !== null) placeSlide(node, mark)
    gl.setScissorTest(false)
    gl.clear()
  }, -1)
  return null
}
