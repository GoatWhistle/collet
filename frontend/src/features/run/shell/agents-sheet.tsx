"use client"

import { WorkflowIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { RunAgents } from "@/features/run/agents"
import type { RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"

export function AgentsSheet({
  report,
  initialOpen,
}: {
  readonly report: RunReport
  readonly initialOpen: boolean
}) {
  const { t } = useT()
  const [open, setOpen] = useState(initialOpen)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" className="h-10 max-sm:size-11 max-sm:px-0">
          <WorkflowIcon data-icon="inline-start" aria-hidden="true" />
          <span className="max-sm:sr-only">{t("run.tabs.agents")}</span>
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="@container gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-3xl"
      >
        <SheetTitle className="border-b border-line px-6 py-4 text-title">
          {t("run.tabs.agents")}
        </SheetTitle>
        <SheetDescription className="sr-only">{t("run.agents.description")}</SheetDescription>
        <div className="px-4 py-5 sm:px-6">
          <RunAgents report={report} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
