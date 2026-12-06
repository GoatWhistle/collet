import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 px-3 touch:min-h-11 touch:text-base py-1 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground md:h-9 well rounded-md text-base outline-none transition-[border-color,box-shadow,background-color] duration-(--duration-fast) placeholder:text-subtle-foreground hover:border-line-loud focus-visible:border-signal focus-visible:ring-3 focus-visible:ring-signal/25 focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/25 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
