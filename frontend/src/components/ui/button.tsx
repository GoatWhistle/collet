import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap outline-none select-none transition-[background-color,border-color,color,box-shadow,transform,filter] duration-(--duration-fast) ease-out-quint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:translate-y-px active:not-aria-[haspopup]:scale-[0.985] disabled:pointer-events-none disabled:opacity-45 disabled:saturate-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "signal-fill border-signal-strong/70 font-semibold hover:brightness-110 active:brightness-95 active:inset-shadow-groove",
        outline:
          "border-line-strong bg-surface-1 text-foreground inset-shadow-bevel shadow-e1 hover:border-line-loud hover:bg-surface-2 aria-expanded:border-line-loud aria-expanded:bg-surface-2",
        secondary:
          "anodized text-secondary-foreground hover:bg-surface-4 hover:border-line-loud aria-expanded:bg-surface-4",
        ghost:
          "text-muted-foreground hover:bg-surface-3/70 hover:text-foreground aria-expanded:bg-surface-3/70 aria-expanded:text-foreground",
        destructive:
          "border-destructive/35 bg-destructive/12 text-destructive inset-shadow-bevel hover:border-destructive/55 hover:bg-destructive/20 focus-visible:outline-destructive",
        link: "text-signal-ink underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3 touch:min-h-11 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 rounded-sm px-2 text-xs in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 rounded-[calc(var(--radius-md)-1px)] px-2.5 text-[0.8rem] touch:min-h-11 touch:px-3.5 touch:text-sm in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-2 px-4 md:h-10 touch:min-h-11 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-9 touch:min-h-11 touch:min-w-11",
        "icon-xs":
          "size-6 rounded-sm in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 touch:min-h-11 touch:min-w-11 rounded-[calc(var(--radius-md)-1px)] in-data-[slot=button-group]:rounded-md",
        "icon-lg": "size-11 md:size-10 touch:min-h-11 touch:min-w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
