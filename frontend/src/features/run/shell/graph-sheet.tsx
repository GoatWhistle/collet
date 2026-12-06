"use client"

import { NetworkIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { OperationGraph } from "@/features/run/graph"
import type { RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"

export function GraphSheet({
  report,
  initial,
}: {
  readonly report: RunReport
  readonly initial: string | null
}) {
  const { t } = useT()
  const [open, setOpen] = useState(initial !== null)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" className="h-10 max-sm:size-11 max-sm:px-0">
          <NetworkIcon data-icon="inline-start" aria-hidden="true" />
          <span className="max-sm:sr-only">{t("graph.open")}</span>
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="flex flex-col gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-7xl lg:overflow-hidden"
      >
        <SheetTitle className="border-b border-line px-6 py-4 text-title">
          {t("graph.open")}
        </SheetTitle>
        <SheetDescription className="sr-only">{t("graph.description")}</SheetDescription>
        <OperationGraph report={report} initialNode={initial === "1" ? null : initial} />
      </SheetContent>
    </Sheet>
  )
}
