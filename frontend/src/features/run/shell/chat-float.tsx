"use client"

import { Maximize2Icon, MessageSquareIcon, Minimize2Icon, XIcon } from "lucide-react"
import { motion } from "motion/react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import type { RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { ChatPanel } from "../chat/chat-panel"

const SHOWN = { opacity: 1, scale: 1, y: 0, visibility: "visible" as const }
const HIDDEN = { opacity: 0, scale: 0.96, y: 16, transitionEnd: { visibility: "hidden" as const } }

const SIZES = ["compact", "normal", "large"] as const
type Size = (typeof SIZES)[number]

const FRAME: Record<Size, string> = {
  compact:
    "inset-x-0 bottom-0 h-[42svh] rounded-t-2xl border-t sm:h-72 sm:w-[22rem] sm:rounded-2xl sm:border",
  normal:
    "inset-x-0 bottom-0 h-[70svh] rounded-t-2xl border-t sm:h-[min(40rem,calc(100svh-8rem))] sm:w-[26rem] sm:rounded-2xl sm:border",
  large:
    "inset-0 sm:inset-auto sm:h-[calc(100svh-8rem)] sm:w-[min(48rem,calc(100vw-3rem))] sm:rounded-2xl sm:border",
}

function ChatControls({
  size,
  onSize,
  onClose,
}: {
  readonly size: Size
  readonly onSize: (size: Size) => void
  readonly onClose: () => void
}) {
  const { t } = useT()
  const index = SIZES.indexOf(size)
  const bigger = SIZES[index + 1]
  const smaller = SIZES[index - 1]
  return (
    <>
      {bigger !== undefined && (
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={t("run.chat.grow")}
          title={t("run.chat.grow")}
          onClick={() => onSize(bigger)}
        >
          <Maximize2Icon />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label={t(smaller === undefined ? "run.chat.close" : "run.chat.shrink")}
        title={t(smaller === undefined ? "run.chat.close" : "run.chat.shrink")}
        onClick={() => (smaller === undefined ? onClose() : onSize(smaller))}
      >
        <Minimize2Icon />
      </Button>
    </>
  )
}

export function ChatFloat({ report }: { readonly report: RunReport }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [size, setSize] = useState<Size>("normal")
  useEffect(() => {
    if (open) setMounted(true)
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])
  const close = () => setOpen(false)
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
          onAnimationComplete={() => {
            if (!open) setSize("normal")
          }}
          style={{ transformOrigin: "bottom right" }}
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden border-line-strong bg-background shadow-e3 transition-[width,height] duration-300 ease-out-quint sm:inset-auto sm:right-6 sm:bottom-24",
            FRAME[size],
          )}
        >
          <ChatPanel
            report={report}
            onClose={close}
            actions={<ChatControls size={size} onSize={setSize} onClose={close} />}
          />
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
