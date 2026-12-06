"use client"

import { motion } from "motion/react"
import { type Locale, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const LABELS: Record<Locale, string> = { ru: "RU", en: "EN" }

export function LocaleSwitch() {
  const { locale, setLocale, t } = useT()
  return (
    <div
      role="radiogroup"
      aria-label={t("common.language")}
      className="well inline-flex h-9 items-center gap-0.5 rounded-md p-0.5 touch:h-auto"
    >
      {(Object.keys(LABELS) as Locale[]).map((item) => {
        const active = item === locale
        return (
          // biome-ignore lint/a11y/useSemanticElements: a segmented control of two buttons, not a form radio
          <button
            key={item}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setLocale(item)}
            className={cn(
              "relative inline-flex h-full min-w-10 items-center justify-center rounded-sm px-2 text-xs touch:min-h-11 touch:min-w-11 font-medium tracking-[0.06em] transition-colors duration-(--duration-fast)",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="locale-thumb"
                className="anodized absolute inset-0 rounded-sm"
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            <span className="relative">{LABELS[item]}</span>
          </button>
        )
      })}
    </div>
  )
}
