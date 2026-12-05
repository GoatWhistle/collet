"use client"

import { type RefObject, useEffect, useState } from "react"

export interface BoxSize {
  readonly width: number
  readonly height: number
}

export function useBoxSize(ref: RefObject<HTMLElement | null>): BoxSize | null {
  const [size, setSize] = useState<BoxSize | null>(null)
  useEffect(() => {
    const node = ref.current
    if (node === null) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return
      const { width, height } = entry.contentRect
      setSize((current) =>
        current !== null && current.width === width && current.height === height
          ? current
          : { width, height },
      )
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref])
  return size
}
