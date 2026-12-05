"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { useDelayed } from "./use-webgl"

const SLOTS = ["one", "two", "three", "four"]

export function GallerySkeleton() {
  const shown = useDelayed(true)
  if (!shown) return null
  return (
    <div className="grid divide-y divide-line rounded-xl border border-line" aria-hidden="true">
      {SLOTS.map((slot) => (
        <div key={slot} className="flex items-center gap-4 px-4 py-2">
          <Skeleton className="h-16 w-24 rounded-md" />
          <div className="grid gap-2">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
      ))}
    </div>
  )
}
