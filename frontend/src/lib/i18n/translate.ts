import type { Dictionary, Locale, MessageKey } from "./resources"

export type Vars = Readonly<Record<string, string | number>>

function lookup(dictionary: Dictionary, key: string): unknown {
  let node: unknown = dictionary
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return node
}

function pluralOf(node: object, locale: Locale, count: number): string | undefined {
  const forms = node as Record<string, unknown>
  const category = new Intl.PluralRules(locale).select(count)
  const value = forms[category] ?? forms.other
  return typeof value === "string" ? value : undefined
}

function fill(template: string, vars: Vars | undefined, locale: Locale): string {
  if (vars === undefined) return template
  return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    const value = vars[name]
    if (value === undefined) return ""
    return typeof value === "number" ? new Intl.NumberFormat(locale).format(value) : value
  })
}

export function translate(
  dictionary: Dictionary,
  locale: Locale,
  key: MessageKey,
  vars?: Vars,
): string {
  const node = lookup(dictionary, key)
  if (typeof node === "string") return fill(node, vars, locale)
  if (typeof node === "object" && node !== null) {
    const count = typeof vars?.count === "number" ? vars.count : 0
    const form = pluralOf(node, locale, count)
    if (form !== undefined) return fill(form, vars, locale)
  }
  return key
}
