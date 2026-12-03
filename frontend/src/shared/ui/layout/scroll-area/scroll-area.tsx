import { clsx } from "clsx"
import type { HTMLAttributes, Ref } from "react"
import styles from "./scroll-area.module.css"

export type ScrollAxis = "block" | "inline"

const AXIS_CLASS: Readonly<Record<ScrollAxis, string | undefined>> = {
  block: styles.block,
  inline: styles.inline,
}

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  readonly axis?: ScrollAxis
  readonly ref?: Ref<HTMLDivElement> | undefined
}

export function ScrollArea({ axis = "block", className, ...rest }: ScrollAreaProps) {
  return <div {...rest} className={clsx(styles.area, AXIS_CLASS[axis], className)} />
}
