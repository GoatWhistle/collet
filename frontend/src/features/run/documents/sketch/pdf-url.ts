"use client"

import { useEffect, useState } from "react"

export function usePdfViewer(): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  useEffect(() => setEnabled(window.navigator.pdfViewerEnabled !== false), [])
  return enabled
}

export function useObjectUrl(blob: Blob | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (blob === undefined) return
    const next = URL.createObjectURL(
      blob.type === "" ? new Blob([blob], { type: "application/pdf" }) : blob,
    )
    setUrl(next)
    return () => {
      URL.revokeObjectURL(next)
      setUrl(null)
    }
  }, [blob])
  return url
}
