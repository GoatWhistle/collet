import type { Locale, MessageKey } from "./resources"

export interface CheckText {
  readonly key: MessageKey
  readonly vars: Readonly<Record<string, number>>
}

const MODE_CHECK = "mode_within_reference_and_machine_limits"

const CHECKS: readonly (readonly [RegExp, MessageKey, readonly string[]])[] = [
  [/^reach_ok:([\d.]+)>=([\d.]+)$/, "documents.checks.reach", ["tool", "need"]],
  [/^diameter_ok:([\d.]+)\/([\d.]+)$/, "documents.checks.diameter", ["tool", "hole"]],
  [/^corner_ok:R([\d.]+)<=R([\d.]+)$/, "documents.checks.corner", ["tool", "corner"]],
  [/^opening_ok:([\d.]+)<=([\d.]+)$/, "documents.checks.opening", ["tool", "opening"]],
]

export function checkText(code: string): CheckText | null {
  if (code === MODE_CHECK) return { key: "documents.checks.mode", vars: {} }
  for (const [pattern, key, names] of CHECKS) {
    const match = pattern.exec(code)
    if (match !== null)
      return {
        key,
        vars: Object.fromEntries(names.map((name, index) => [name, Number(match[index + 1])])),
      }
  }
  return null
}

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
