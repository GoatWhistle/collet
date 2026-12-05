"use client"

import { useContext, useEffect } from "react"
import { LocaleContext, type LocaleValue } from "./locale-provider"
import type { MessageKey } from "./resources"

export function useT(): LocaleValue {
  const value = useContext(LocaleContext)
  if (value === null) throw new Error("useT needs LocaleProvider")
  return value
}

export function useDocumentTitle(key: MessageKey | null, detail?: string): void {
  const { t } = useT()
  useEffect(() => {
    const product = t("common.product")
    const page = key === null ? null : t(key)
    const parts = [detail, page].filter(
      (part): part is string => part !== undefined && part !== null,
    )
    document.title =
      parts.length === 0 ? `${product} | ${t("common.tagline")}` : `${parts.join(" ")} | ${product}`
  }, [t, key, detail])
}
