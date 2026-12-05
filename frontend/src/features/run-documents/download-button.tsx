"use client"

import { CheckIcon, DownloadIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"
import { EASE_OUT } from "./motion"

export interface DownloadButtonProps {
  readonly href: string | null
  readonly filename?: string
}

export function DownloadButton({ href, filename }: DownloadButtonProps) {
  const { t } = useT()
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const timer = window.setTimeout(() => setDone(false), 1600)
    return () => window.clearTimeout(timer)
  }, [done])
  const icon = (
    <span className="relative grid size-4 place-items-center" aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={done ? "done" : "idle"}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ duration: 0.16, ease: EASE_OUT }}
          className="grid place-items-center"
        >
          {done ? (
            <CheckIcon className="size-4 text-success" />
          ) : (
            <DownloadIcon className="size-4" />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  )
  if (href === null)
    return (
      <Button variant="outline" disabled>
        {icon}
        {t("common.actions.download")}
      </Button>
    )
  return (
    <Button variant="outline" asChild>
      <a href={href} download={filename} onClick={() => setDone(true)}>
        {icon}
        {t("common.actions.download")}
      </a>
    </Button>
  )
}
