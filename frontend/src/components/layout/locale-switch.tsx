"use client"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { type Locale, useT } from "@/lib/i18n"

const LABELS: Record<Locale, string> = { ru: "RU", en: "EN" }

export function LocaleSwitch() {
  const { locale, setLocale, t } = useT()
  return (
    <ToggleGroup
      type="single"
      size="sm"
      variant="outline"
      value={locale}
      aria-label={t("common.language")}
      onValueChange={(value) => {
        if (value === "ru" || value === "en") setLocale(value)
      }}
    >
      {(Object.keys(LABELS) as Locale[]).map((item) => (
        <ToggleGroupItem key={item} value={item} className="h-8 min-w-10 font-mono text-xs">
          {LABELS[item]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
