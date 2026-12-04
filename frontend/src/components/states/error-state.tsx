"use client"

import { RotateCwIcon, TriangleAlertIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { errorKey, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface ErrorStateProps {
  readonly error: unknown
  readonly onRetry?: () => void
  readonly className?: string
  readonly compact?: boolean
}

export function ErrorState({ error, onRetry, className, compact = false }: ErrorStateProps) {
  const { t } = useT()
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-center",
        compact ? "py-6" : "min-h-64 py-16",
        className,
      )}
    >
      <TriangleAlertIcon className="size-8 text-warning" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-medium">{t("errors.title")}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{t(errorKey(error))}</p>
      </div>
      {onRetry !== undefined && (
        <Button variant="outline" size="lg" onClick={onRetry}>
          <RotateCwIcon />
          {t("common.actions.retry")}
        </Button>
      )}
    </div>
  )
}
