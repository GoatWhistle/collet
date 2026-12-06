import { useCallback, useSyncExternalStore } from "react"

export function matchesMedia(query: string): boolean {
  return typeof window !== "undefined" && window.matchMedia(query).matches
}

export function useMediaQuery(query: string, server = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener("change", onChange)
      return () => media.removeEventListener("change", onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => matchesMedia(query),
    () => server,
  )
}
