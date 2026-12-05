"use client"

import Image from "next/image"
import type { MachineKind, ToolShape } from "@/components/three"
import { cn } from "@/lib/utils"

export type ModelName = `machine-${MachineKind}` | `tool-${ToolShape}`

export interface ModelImageProps {
  readonly name: ModelName
  readonly label?: string
  readonly priority?: boolean
  readonly className?: string
}

export function ModelImage({ name, label = "", priority = false, className }: ModelImageProps) {
  const shared = {
    alt: label,
    fill: true,
    unoptimized: true,
    priority,
    draggable: false,
  }
  return (
    <>
      <Image
        {...shared}
        src={`/flat/${name}-light.webp`}
        className={cn("object-contain dark:hidden", className)}
      />
      <Image
        {...shared}
        src={`/flat/${name}-dark.webp`}
        className={cn("hidden object-contain dark:block", className)}
      />
    </>
  )
}
