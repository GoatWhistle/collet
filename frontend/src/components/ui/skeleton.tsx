import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-shimmer rounded-md bg-surface-2 bg-[linear-gradient(100deg,transparent_30%,var(--bevel-strong)_50%,transparent_70%)] bg-[length:220%_100%] bg-no-repeat motion-reduce:animate-none", className)}
      {...props}
    />
  )
}

export { Skeleton }
