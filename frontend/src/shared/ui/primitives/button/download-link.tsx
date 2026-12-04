import { clsx } from "clsx"
import type { ReactNode } from "react"
import {
  ButtonContent,
  type ButtonSize,
  type ButtonVariant,
  SIZE_CLASS,
  VARIANT_CLASS,
} from "./button"
import styles from "./button.module.css"

export interface DownloadLinkProps {
  readonly href: string
  readonly variant?: ButtonVariant
  readonly size?: ButtonSize
  readonly className?: string | undefined
  readonly children: ReactNode
}

export function DownloadLink({
  href,
  variant = "secondary",
  size = "compact",
  className,
  children,
}: DownloadLinkProps) {
  return (
    <a
      href={href}
      download
      className={clsx(styles.button, VARIANT_CLASS[variant], SIZE_CLASS[size], className)}
    >
      <ButtonContent icon="download">{children}</ButtonContent>
    </a>
  )
}
