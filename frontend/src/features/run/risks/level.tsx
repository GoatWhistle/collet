"use client"

import {
  CircleCheckIcon,
  CircleDashedIcon,
  OctagonAlertIcon,
  TriangleAlertIcon,
} from "lucide-react"
import type { MessageKey } from "@/lib/i18n"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { Tone } from "./machines"

const ICONS = {
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  danger: OctagonAlertIcon,
  none: CircleDashedIcon,
} as const

export const TONE_TEXT: Record<Tone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  none: "text-muted-foreground",
}

export const TONE_BG: Record<Tone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  none: "bg-muted-foreground",
}

const WORDS: Record<Tone, MessageKey> = {
  success: "risks.level.low",
  warning: "risks.level.medium",
  danger: "risks.level.high",
  none: "risks.level.none",
}

export function LevelIcon({
  tone,
  className,
}: {
  readonly tone: Tone
  readonly className?: string
}) {
  const Icon = ICONS[tone]
  return <Icon className={cn("size-4 shrink-0", TONE_TEXT[tone], className)} aria-hidden="true" />
}

export function Level({ tone, className }: { readonly tone: Tone; readonly className?: string }) {
  const { t } = useT()
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <LevelIcon tone={tone} />
      <span>{t(WORDS[tone])}</span>
    </span>
  )
}
