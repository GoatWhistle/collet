"use client"

import { ArrowLeftIcon, ArrowRightIcon, SparklesIcon } from "lucide-react"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface WizardNavProps {
  readonly canBack: boolean
  readonly canNext: boolean
  readonly last: boolean
  readonly onBack: () => void
  readonly onNext: () => void
}

export function WizardNav({ canBack, canNext, last, onBack, onNext }: WizardNavProps) {
  const { t } = useT()

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return
      if (document.querySelector("[role=dialog]") !== null) return
      event.preventDefault()
      onNext()
    }
    window.addEventListener("keydown", press)
    return () => window.removeEventListener("keydown", press)
  }, [onNext])

  return (
    <div className="flex items-center gap-3">
      <Button
        type="button"
        variant="ghost"
        className={cn("h-11 px-4", !canBack && "invisible")}
        disabled={!canBack}
        onClick={onBack}
      >
        <ArrowLeftIcon />
        {t("wizard.nav.back")}
      </Button>
      <Button
        type="button"
        className="ml-auto h-11 gap-3 px-5"
        disabled={!canNext}
        onClick={onNext}
      >
        {last && <SparklesIcon />}
        {last ? t("wizard.launch.submit") : t("wizard.nav.next")}
        <Kbd className="hidden border-signal-foreground/20 bg-signal-foreground/10 text-signal-foreground/75 inset-shadow-none lg:inline-flex">
          {t("wizard.nav.shortcut")}
        </Kbd>
        {!last && <ArrowRightIcon />}
      </Button>
    </div>
  )
}
