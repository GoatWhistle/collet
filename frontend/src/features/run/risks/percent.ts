import type { Locale } from "@/lib/i18n"

const FLOOR = 0.0001

export interface Percent {
  readonly value: string
  readonly below: boolean
}

export function probabilityText(locale: Locale, probability: number): Percent {
  const format = (value: number) =>
    new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 }).format(value)
  if (probability > 0 && probability < FLOOR) return { value: format(FLOOR), below: true }
  return { value: format(probability), below: false }
}
