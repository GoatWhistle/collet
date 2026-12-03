import { clsx } from "clsx"
import { useEffect, useRef } from "react"
import { motionMs } from "../../../motion"
import styles from "./voice-wave.module.css"

export interface VoiceWaveProps {
  readonly level: () => number
  readonly active: boolean
  readonly bars?: number
  readonly className?: string | undefined
}

const RISE = 0.55
const FALL = 0.18
const FLOOR = 0.12
const DEFAULT_BARS = 32

function paint(track: HTMLElement, values: readonly number[]): void {
  values.forEach((value, index) => {
    const bar = track.children[index]
    if (bar instanceof HTMLElement) bar.style.transform = `scaleY(${FLOOR + (1 - FLOOR) * value})`
  })
}

export function VoiceWave({ level, active, bars = DEFAULT_BARS, className }: VoiceWaveProps) {
  const track = useRef<HTMLSpanElement>(null)
  const read = useRef(level)
  read.current = level

  useEffect(() => {
    const element = track.current
    if (element === null || !active) return
    const values = Array.from({ length: bars }, () => 0)
    const step = motionMs("--delay-wave-step")
    let shown = 0
    let last = performance.now()
    let frame = 0
    const draw = (now: number) => {
      const target = read.current()
      shown += (target - shown) * (target > shown ? RISE : FALL)
      if (now - last >= step) {
        last = now
        values.push(shown)
        values.shift()
      } else values[values.length - 1] = shown
      paint(element, values)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [active, bars])

  return (
    <span
      ref={track}
      className={clsx(styles.wave, className)}
      data-active={active}
      aria-hidden="true"
    >
      {Array.from({ length: bars }, (_, index) => `bar-${index}`).map((key) => (
        <i key={key} className={styles.bar} />
      ))}
    </span>
  )
}
