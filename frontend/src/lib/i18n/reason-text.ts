"use client"

import { useCallback } from "react"
import type { Locale, MessageKey } from "./resources"
import type { Vars } from "./translate"
import { useT } from "./use-t"

type Translate = (key: MessageKey, vars?: Vars) => string
type Rule = readonly [RegExp, (match: string[], t: Translate, locale: Locale) => string]

const ID = "([A-Z][A-Z0-9-]*)"

interface Risk {
  readonly id: string
  readonly value: number | null
}

function riskList(list: string): Risk[] {
  return [...list.matchAll(/([A-Z][A-Z0-9-]*)=([\d.]+|n\/a)/g)].map((found) => ({
    id: found[1] ?? "",
    value: found[2] === "n/a" ? null : Number(found[2]),
  }))
}

function chosenRisk(chosen: string, list: string, t: Translate, locale: Locale): string {
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 })
  const entries = riskList(list)
  const own = entries.find((entry) => entry.id === chosen)?.value
  if (own === undefined || own === null)
    return t("run.why.minRisk", { risks: risks(list, t, locale) })
  const others = entries.filter((entry) => entry.id !== chosen && entry.value !== null)
  const best = others.reduce<Risk | null>(
    (low, entry) => (low === null || (entry.value ?? 1) < (low.value ?? 1) ? entry : low),
    null,
  )
  const risk = percent.format(own)
  if (best === null || best.value === null) return t("run.why.riskAlone", { risk })
  const otherRisk = percent.format(best.value)
  if (percent.format(best.value) === risk) {
    const same = others.filter((entry) => percent.format(entry.value ?? 0) === risk)
    return t("run.why.riskSame", { risk, others: same.map((entry) => entry.id).join(", ") })
  }
  const key = own < best.value ? "run.why.riskLower" : "run.why.riskHigher"
  return t(key, { risk, other: best.id, otherRisk })
}

function risks(list: string, t: Translate, locale: Locale): string {
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 })
  return list.replace(/([A-Z][A-Z0-9-]*)=([\d.]+|n\/a)/g, (_, id: string, value: string) =>
    value === "n/a" ? `${id} ${t("run.why.noRisk")}` : `${id} ${percent.format(Number(value))}`,
  )
}

const FAILURES: readonly (readonly [RegExp, MessageKey])[] = [
  [/^machine_\S+_below_mode_/, "run.why.belowMode"],
  [/^tool_\S+_too_short_/, "run.why.toolShort"],
  [/^(reamer|drill)_\S+_hole_/, "run.why.holeTool"],
  [/^tool_radius_/, "run.why.cornerTool"],
  [/^mode_\S+_material_/, "run.why.modeMaterial"],
  [/^mode_\S+_not_for_/, "run.why.modeMachine"],
]

function failure(code: string, t: Translate): string {
  const known = FAILURES.find(([pattern]) => pattern.test(code))
  return t(known?.[1] ?? "run.why.checkFailed")
}

const RULES: readonly Rule[] = [
  [
    /transition_check_failed:\s*[A-Z0-9]+:\s*(\S+)/g,
    (m, t) => failure((m[1] ?? "").replace(/;$/, ""), t),
  ],
  [
    /positioning_limit_([\d.]+)_coarser_than_tolerance_([\d.]+)/g,
    (m, t) => t("run.why.positioning", { limit: m[1] ?? "", tolerance: m[2] ?? "" }),
  ],
  [/operation_not_in_machine_list/g, (_, t) => t("run.why.notListed")],
  [
    new RegExp(`min_risk_and_setups:${ID} \\(([^)]*)\\)`, "g"),
    (m, t, locale) => chosenRisk(m[1] ?? "", m[2] ?? "", t, locale),
  ],
  [new RegExp(`only_eligible:${ID}`, "g"), (_, t) => t("run.why.onlyEligible")],
  [
    new RegExp(`pinned_by_engineer_to_${ID}`, "g"),
    (m, t) => t("run.why.pinnedTo", { machine: m[1] ?? "" }),
  ],
  [new RegExp(`pinned_by_engineer:${ID}`, "g"), (_, t) => t("run.why.pinned")],
  [/forbidden_by_engineer/g, (_, t) => t("run.why.forbidden")],
  [/machine_not_listed_for_operation_in_A05_02/g, (_, t) => t("run.why.notListed")],
  [/machine_unavailable/g, (_, t) => t("run.why.unavailable")],
  [/machine_missing_in_catalog|machine_not_found/g, (_, t) => t("run.why.missing")],
  [/no_machines_listed/g, (_, t) => t("run.why.noMachines")],
  [/no_tool_for_element/g, (_, t) => t("run.why.noTool")],
  [/transition_check_failed/g, (_, t) => t("run.why.checkFailed")],
  [/blank_exceeds_work_envelope/g, (_, t) => t("run.why.envelope")],
  [/workplace_change/g, (_, t) => t("run.why.workplace")],
  [
    new RegExp(`tool_${ID}_not_for_${ID}`, "g"),
    (m, t) => t("run.why.toolNotFor", { tool: m[1] ?? "", machine: m[2] ?? "" }),
  ],
  [
    new RegExp(`fixture_${ID}_not_for_${ID}`, "g"),
    (m, t) => t("run.why.fixtureNotFor", { fixture: m[1] ?? "", machine: m[2] ?? "" }),
  ],
  [
    /tools_(\d+)_exceed_magazine_(\d+)/g,
    (m, t) => t("run.why.magazine", { tools: m[1] ?? "", slots: m[2] ?? "" }),
  ],
  [/tool_not_in_catalog/g, (_, t) => t("run.why.toolMissing")],
  [/mode_not_in_catalog/g, (_, t) => t("run.why.modeMissing")],
]

export function reasonText(text: string, t: Translate, locale: Locale): string {
  let result = text
  for (const [pattern, render] of RULES)
    result = result.replace(pattern, (...args: unknown[]) =>
      render(args.filter((arg) => typeof arg === "string") as string[], t, locale),
    )
  return locale === "ru" ? result.replace(/(\d)\.(\d)/g, "$1,$2") : result
}

export function useReasonText(): (text: string) => string {
  const { t, locale } = useT()
  return useCallback((text: string) => reasonText(text, t, locale), [t, locale])
}
