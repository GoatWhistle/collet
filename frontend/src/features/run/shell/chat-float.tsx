"use client"

import { MessageSquareIcon, XIcon } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import type { RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { ChatPanel } from "../chat/chat-panel"

const SHOWN = { opacity: 1, scale: 1, y: 0, visibility: "visible" as const }
const HIDDEN = { opacity: 0, scale: 0.96, y: 16, transitionEnd: { visibility: "hidden" as const } }

export function ChatFloat({ report }: { readonly report: RunReport }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    if (open) setMounted(true)
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])
  return (
    <>
      {mounted && (
        <motion.div
          role="dialog"
          aria-label={t("run.chat.title")}
          aria-hidden={!open}
          inert={!open}
          initial={HIDDEN}
          animate={open ? SHOWN : HIDDEN}
          transition={{ duration: open ? 0.22 : 0.14, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: "bottom right" }}
          className="fixed inset-0 z-50 flex flex-col bg-background sm:inset-auto sm:right-6 sm:bottom-24 sm:h-[min(40rem,calc(100svh-8rem))] sm:w-[26rem] sm:overflow-hidden sm:rounded-2xl sm:border sm:border-line-strong sm:shadow-e3"
        >
          <ChatPanel report={report} onClose={() => setOpen(false)} />
        </motion.div>
      )}
      <Button
        size="icon"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={t(open ? "run.chat.close" : "run.chat.open")}
        className={cn(
          "fixed right-5 bottom-5 z-50 size-14 rounded-full shadow-e3 md:right-6 md:bottom-6",
          open && "max-sm:hidden",
        )}
      >
        {open ? <XIcon className="size-6" /> : <MessageSquareIcon className="size-6" />}
      </Button>
    </>
  )
}
