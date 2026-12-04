"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { useDelayed } from "./use-webgl"

const SLOTS = ["one", "two", "three", "four", "five", "six"]

export function GallerySkeleton({ count = 3 }: { readonly count?: number }) {
  const shown = useDelayed(true)
  if (!shown) return null
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {SLOTS.slice(0, count).map((slot) => (
        <div key={slot} className="overflow-hidden rounded-2xl border">
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="grid gap-2 p-5">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      ))}
    </div>
  )
}
