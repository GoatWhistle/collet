import type { Locale } from "./resources"

export function readableMeasure(text: string, locale: Locale, mm: string): string {
  return text
    .replace(/(?<![\w#-])\d+(?:[.,]\d+)?(?![\w-])/g, (raw) => {
      const digits = raw.split(/[.,]/)[1]?.length ?? 0
      return new Intl.NumberFormat(locale, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        useGrouping: false,
      }).format(Number(raw.replace(",", ".")))
    })
    .replace(/\bmm\b/g, mm)
    .replaceAll("<=", "≤")
    .replaceAll(">=", "≥")
}

export function readableParameter(parameter: string): string {
  return parameter.replaceAll("_", " ")
}

export function instrumentName(instrument: string): string {
  return instrument.split(", ")[0] ?? instrument
}
