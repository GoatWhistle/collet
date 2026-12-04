"use client"

import { createContext, type ReactNode, useCallback, useEffect, useMemo, useState } from "react"
import { dictionaries, LOCALES, type Locale, type MessageKey } from "./resources"
import { translate, type Vars } from "./translate"

const STORAGE_KEY = "locale"

export interface LocaleValue {
  readonly locale: Locale
  readonly setLocale: (locale: Locale) => void
  readonly t: (key: MessageKey, vars?: Vars) => string
}

export const LocaleContext = createContext<LocaleValue | null>(null)

function storedLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved !== null && (LOCALES as readonly string[]).includes(saved)) return saved as Locale
  } catch {
    return "ru"
  }
  const preferred = window.navigator.languages.find((language) =>
    LOCALES.some((locale) => language.startsWith(locale)),
  )
  return preferred?.startsWith("en") === true ? "en" : "ru"
}

export function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const [locale, setState] = useState<Locale>("ru")

  useEffect(() => setState(storedLocale()), [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      return
    }
  }, [])

  const value = useMemo<LocaleValue>(
    () => ({
      locale,
      setLocale,
      t: (key, vars) => translate(dictionaries[locale], locale, key, vars),
    }),
    [locale, setLocale],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}
