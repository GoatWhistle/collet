"use client"

import { PlusIcon } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useT } from "@/lib/i18n"

export function NewRunButton() {
  const { t } = useT()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button asChild size="icon" className="size-9 rounded-full">
          <Link href="/runs/new" aria-label={t("common.nav.newRun")}>
            <PlusIcon className="size-5" strokeWidth={2.25} />
          </Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{t("common.nav.newRun")}</TooltipContent>
    </Tooltip>
  )
}
