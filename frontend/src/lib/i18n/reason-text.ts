"use client"

import { useCallback } from "react"
import type { Schemas } from "@/lib/api"
import { dictionaries, type Locale, type MessageKey } from "./resources"
import type { Vars } from "./translate"
import { useT } from "./use-t"

export type Reason = Schemas["ReasonSchema"]

type Translate = (key: MessageKey, vars?: Vars) => string
type ReasonCode = keyof (typeof dictionaries)["ru"]["reasons"]
type Rename = (value: string) => string

function isReasonCode(code: string): code is ReasonCode {
  return code in dictionaries.ru.reasons
}

function value(raw: string, locale: Locale, rename: Rename): string {
  const number = Number(raw)
  if (raw !== "" && Number.isFinite(number))
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 4, useGrouping: false }).format(
      number,
    )
  return rename(raw)
}

export function reasonText(
  reason: Reason,
  t: Translate,
  locale: Locale,
  rename: Rename = (raw) => raw,
): string {
  const vars = Object.fromEntries(
    Object.entries(reason.params).map(([name, raw]) => [name, value(raw, locale, rename)]),
  )
  const own = isReasonCode(reason.code) ? t(`reasons.${reason.code}`, vars) : reason.text
  const causes = (reason.causes ?? [])
    .map((cause) => reasonText(cause, t, locale, rename))
    .filter((text) => text !== "")
  if (causes.length === 0) return own
  return own === "" ? causes.join("; ") : `${own}: ${causes.join("; ")}`
}

export function useReasonText(rename?: Rename): (reason: Reason) => string {
  const { t, locale } = useT()
  return useCallback((reason: Reason) => reasonText(reason, t, locale, rename), [t, locale, rename])
}
