import { clsx } from "clsx"
import type { ButtonHTMLAttributes, Ref } from "react"
import { Icon, type IconName } from "../icon/icon"
import styles from "./icon-button.module.css"

export type IconButtonTone = "ghost" | "primary" | "danger"

const TONE_CLASS: Readonly<Record<IconButtonTone, string | undefined>> = {
  ghost: styles.ghost,
  primary: styles.primary,
  danger: styles.danger,
}

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type" | "aria-label"> {
  readonly icon: IconName
  readonly label: string
  readonly tone?: IconButtonTone
  readonly pending?: boolean
  readonly type?: "button" | "submit"
  readonly ref?: Ref<HTMLButtonElement> | undefined
}

export function IconButton({
  icon,
  label,
  tone = "ghost",
  pending = false,
  type = "button",
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      title={label}
      aria-busy={pending || undefined}
      className={clsx(styles.button, TONE_CLASS[tone], className)}
    >
      <Icon
        name={pending ? "loader" : icon}
        size="sm"
        className={pending ? styles.spin : undefined}
      />
    </button>
  )
}
