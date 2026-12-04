"use client"

import { MessageSquareIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type { RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { ChatPanel } from "../chat/chat-panel"

type Report = RunReport

export function ChatAside({
  report,
  open,
  onOpenChange,
}: {
  readonly report: Report
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          key="chat"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24, transition: { duration: 0.14 } }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="hidden w-[380px] shrink-0 border-l bg-background/60 lg:block"
        >
          <ChatPanel report={report} onClose={() => onOpenChange(false)} />
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

export function ChatToggle({ onOpen }: { readonly onOpen: () => void }) {
  const { t } = useT()
  return (
    <Button variant="outline" className="hidden h-10 rounded-xl lg:inline-flex" onClick={onOpen}>
      <MessageSquareIcon />
      {t("run.chat.title")}
    </Button>
  )
}

export function ChatSheet({ report }: { readonly report: Report }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const pending = report.decisions.filter((decision) => decision.chosen === null).length
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          size="lg"
          className="fixed right-4 bottom-4 z-30 h-12 rounded-full px-5 shadow-2xl lg:hidden"
          aria-label={t("run.chat.open")}
        >
          <MessageSquareIcon />
          {t("run.chat.title")}
          {pending > 0 && <span className="size-2 rounded-full bg-signal" aria-hidden="true" />}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="h-[85svh] gap-0 rounded-t-2xl p-0"
      >
        <SheetTitle className="sr-only">{t("run.chat.title")}</SheetTitle>
        <ChatPanel report={report} onClose={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}
