export const EASE_OUT = [0.22, 1, 0.36, 1] as const

export function rise(index: number) {
  return {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.24, ease: EASE_OUT, delay: Math.min(index, 12) * 0.03 },
  }
}
