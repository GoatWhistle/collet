import { matchesMedia, useMediaQuery } from "@/lib/media"

const DOCKED = "(min-width: 64rem)"

export function useDocked(): boolean {
  return useMediaQuery(DOCKED)
}

export function isDocked(): boolean {
  return matchesMedia(DOCKED)
}
