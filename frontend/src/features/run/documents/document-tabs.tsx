"use client"

import { motion } from "motion/react"
import { Tabs as TabsPrimitive } from "radix-ui"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { EASE_OUT } from "../motion"
import { DOCUMENT_TABS, type DocumentTab, documentTabLabel, documentTabTitle } from "./tabs"

export interface DocumentTabsProps {
  readonly value: DocumentTab
  readonly className?: string
}

export function DocumentTabs({ value, className }: DocumentTabsProps) {
  const { t } = useT()
  return (
    <TabsPrimitive.List
      aria-label={t("documents.open")}
      className={cn(
        "well inline-flex h-9 items-center gap-0.5 rounded-md p-0.5 touch:h-auto",
        className,
      )}
    >
      {DOCUMENT_TABS.map((tab) => {
        const active = tab === value
        return (
          <TabsPrimitive.Trigger
            key={tab}
            value={tab}
            title={t(documentTabTitle[tab])}
            className={cn(
              "relative inline-flex h-full flex-1 items-center justify-center rounded-sm px-3 touch:min-h-11 max-sm:px-2 text-sm font-medium whitespace-nowrap transition-colors duration-(--duration-fast)",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="document-tab"
                className="anodized absolute inset-0 rounded-sm"
                transition={{ duration: 0.22, ease: EASE_OUT }}
              />
            )}
            <span className="relative">{t(documentTabLabel[tab])}</span>
          </TabsPrimitive.Trigger>
        )
      })}
    </TabsPrimitive.List>
  )
}
