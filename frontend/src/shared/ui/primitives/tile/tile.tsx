import { clsx } from "clsx"
import type { CSSProperties, ReactNode } from "react"
import styles from "./tile.module.css"

export type TileTone = "raised" | "sunken"

export interface TileProps {
  readonly tone?: TileTone
  readonly pressed?: boolean | undefined
  readonly dashed?: boolean | undefined
  readonly onClick?: (() => void) | undefined
  readonly style?: CSSProperties | undefined
  readonly className?: string | undefined
  readonly children: ReactNode
}

const TONE_CLASS: Readonly<Record<TileTone, string | undefined>> = {
  raised: undefined,
  sunken: styles.sunken,
}

export function Tile({
  tone = "raised",
  pressed,
  dashed = false,
  onClick,
  style,
  className,
  children,
}: TileProps) {
  const classes = clsx(styles.tile, TONE_CLASS[tone], dashed && styles.dashed, className)
  if (onClick === undefined)
    return (
      <div className={classes} style={style}>
        {children}
      </div>
    )
  return (
    <button
      type="button"
      className={clsx(classes, styles.interactive)}
      style={style}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
