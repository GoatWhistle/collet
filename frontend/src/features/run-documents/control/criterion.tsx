"use client"

import { CrosshairIcon } from "lucide-react"
import { useT } from "@/lib/i18n"

export function Criterion({ text, precise }: { readonly text: string; readonly precise: boolean }) {
  const { t } = useT()
  if (!precise) return <span className="tabular-nums">{text}</span>
  return (
    <span
      className="inline-flex items-center gap-1.5 font-medium text-signal-ink tabular-nums"
      title={t("documents.control.precise")}
    >
      <CrosshairIcon className="size-3.5 shrink-0" aria-hidden="true" />
      {text}
      <span className="sr-only">{t("documents.control.precise")}</span>
    </span>
  )
}
