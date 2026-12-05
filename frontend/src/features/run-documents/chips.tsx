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
        "inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground/85",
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
