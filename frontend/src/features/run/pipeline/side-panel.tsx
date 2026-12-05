"use client"

import { XIcon } from "lucide-react"
import { motion } from "motion/react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"
import { EASE_OUT } from "../motion"

export interface SidePanelProps {
  readonly title: ReactNode
  readonly contentKey: string
  readonly actions?: ReactNode
  readonly onClose: () => void
  readonly children: ReactNode
}

export function SidePanel({ title, contentKey, actions, onClose, children }: SidePanelProps) {
  const { t } = useT()
  return (
    <motion.aside
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16, transition: { duration: 0.14 } }}
      transition={{ duration: 0.26, ease: EASE_OUT }}
      aria-live="polite"
      className="panel-glass pointer-events-auto flex max-h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl"
    >
      <header className="flex items-start gap-2 border-b border-line px-5 py-4">
        <motion.div
          key={contentKey}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="grid min-w-0 flex-1 gap-1"
        >
          {title}
        </motion.div>
        <div className="flex shrink-0 gap-0.5">
          {actions}
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={t("run.pipeline.close")}
            onClick={onClose}
          >
            <XIcon />
          </Button>
        </div>
      </header>
      <motion.div
        key={contentKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: EASE_OUT }}
        className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto overscroll-contain px-5 py-4"
      >
        {children}
      </motion.div>
    </motion.aside>
  )
}
