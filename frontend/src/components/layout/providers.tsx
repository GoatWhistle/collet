"use client"

import { MotionConfig } from "motion/react"
import type { ReactNode } from "react"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { QueryProvider } from "@/lib/api/query-provider"
import { LocaleProvider } from "@/lib/i18n"

export function Providers({ children }: { readonly children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <QueryProvider>
        <LocaleProvider>
          <TooltipProvider delayDuration={300}>
            {children}
            <Toaster position="bottom-right" />
          </TooltipProvider>
        </LocaleProvider>
      </QueryProvider>
    </MotionConfig>
  )
}
