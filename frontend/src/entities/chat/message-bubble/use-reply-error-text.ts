import { useCallback } from "react"
import { type MessageKey, useTranslation } from "@/shared/i18n"

export function useReplyErrorText(): (code: string | undefined) => string {
  const { t, i18n } = useTranslation()
  return useCallback(
    (code: string | undefined) => {
      const specific = `errors:api.${code ?? ""}`
      const key = i18n.exists(specific) ? specific : "errors:kind.server"
      return t(key as MessageKey)
    },
    [t, i18n],
  )
}
