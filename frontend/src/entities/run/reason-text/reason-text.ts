import type { useTranslation } from "@/shared/i18n"

type TFunction = ReturnType<typeof useTranslation>["t"]

const REJECTIONS = new Set([
  "machine_missing_in_catalog",
  "machine_unavailable",
  "operation_not_in_machine_list",
  "blank_exceeds_work_envelope",
  "machine_not_listed_for_operation_in_A05_02",
])

const POSITIONING = /^positioning_limit_(.+)_coarser_than_tolerance_(.+)$/

export function rejectionText(t: TFunction, reason: string): string {
  if (REJECTIONS.has(reason))
    return t(`run:rejection.${reason}` as "run:rejection.machine_unavailable")
  const positioning = POSITIONING.exec(reason)
  if (positioning)
    return t("run:rejection.positioning", {
      limit: positioning[1],
      tolerance: positioning[2],
    })
  if (reason.startsWith("transition_check_failed"))
    return t("run:rejection.transition_check_failed", {
      detail: reason.slice(reason.indexOf(":") + 1).trim(),
    })
  return reason
}

export function choiceText(t: TFunction, reason: string): string {
  const [kind, rest = ""] = reason.split(":", 2)
  const machine = rest.split(" ")[0] ?? ""
  if (kind === "only_eligible") return t("run:choice.only", { machine })
  if (kind === "min_risk_and_setups") return t("run:choice.minRisk", { machine })
  if (kind === "transport") return t("run:choice.transport")
  if (kind === "control") return t("run:choice.control")
  return reason
}

export function blockedReasons(t: TFunction, reason: string): string[] {
  return reason.split("; ").map((part) => {
    const [machine, why = ""] = part.split(": ", 2)
    return why === "" ? part : `${machine} ${rejectionText(t, why)}`
  })
}
