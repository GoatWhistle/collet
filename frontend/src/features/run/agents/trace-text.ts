import {
  formatPercent,
  type Locale,
  type MessageKey,
  readableMeasure,
  readableParameter,
  reasonText,
} from "@/lib/i18n"
import type { TraceEntry } from "./report"

type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string

const CYLINDER =
  /^cylinder (#\d+) radius [\d.]+ \(D ([\d.]+)\) axis \(([\d.]+); ([\d.]+)\), z ([\d.]+)\.\.([\d.]+)/
const RISK = /^(\S+) risk ([\d.]+) \(\w+\) at (\S+ \S+), (\d+) h$/

export function traceElement(trace: readonly TraceEntry[]): string | null {
  const requirement = trace.find((entry) => entry.stage === "requirement")
  return requirement?.value.split(" ")[0] ?? null
}

export function traceText(entry: TraceEntry, t: Translate, locale: Locale): string {
  const mm = t("common.units.mm")
  const value = entry.value
  const cylinder = CYLINDER.exec(value)
  if (cylinder !== null) {
    const [, , diameter = "", x = "", y = "", from = "", to = ""] = cylinder
    return readableMeasure(t("agents.trace.cylinder", { diameter, x, y, from, to }), locale, mm)
  }
  const risk = RISK.exec(value)
  if (risk !== null) {
    const [, machine = "", probability = "0", date = "", hours = ""] = risk
    return t("agents.trace.risk", {
      machine,
      value: formatPercent(locale, Number(probability)),
      date,
      hours,
    })
  }
  if (entry.stage === "route") {
    const [head = "", reason = ""] = value.split(/ \((.*)\)$/)
    const text = head.replace(" -> ", " → ")
    return reason === "" ? text : `${text}, ${reasonText(reason, t, locale)}`
  }
  if (entry.stage === "transition")
    return value
      .split("; ")
      .map((part) => part.replace(/^RES_\w+ /, "").replace(/([nF])=(\d+)/g, "$1 $2"))
      .join(", ")
  return readableMeasure(
    readableParameter(
      value
        .replace(/ -> INS-\d+$/, "")
        .replaceAll("..", "–")
        .replaceAll(" -> ", " → "),
    ),
    locale,
    mm,
  ).replace(/\bum\b/g, t("common.units.um"))
}
