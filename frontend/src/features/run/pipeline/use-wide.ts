import { useMediaQuery } from "@/lib/media"

export const PANEL_INSET = 464

export function useWide(): boolean {
  return useMediaQuery("(min-width: 48rem)")
}
