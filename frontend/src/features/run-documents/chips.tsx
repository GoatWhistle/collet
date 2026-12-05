import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function Code({
  children,
  className,
}: {
  readonly children: ReactNode
  readonly className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-xs border border-line-strong bg-surface-2 px-1.5 py-px font-mono text-xs text-foreground/90 inset-shadow-bevel",
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Minutes({ value, unit }: { readonly value: string; readonly unit: string }) {
  return (
    <span className="whitespace-nowrap tabular-nums">
      {value}
      <span className="ml-1 text-xs text-muted-foreground">{unit}</span>
    </span>
  )
}
