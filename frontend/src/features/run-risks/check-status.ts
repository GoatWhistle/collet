import { CircleCheckIcon, OctagonXIcon, TriangleAlertIcon, WrenchIcon } from "lucide-react"
import type { MessageKey } from "@/lib/i18n"
import { dictionaries } from "@/lib/i18n/resources"
import type { Check } from "./report"

export type { Check }

export type CheckStatus = Check["status"]

export const STATUS = {
  passed: { icon: CircleCheckIcon, text: "text-success", stroke: "stroke-success" },
  repaired: { icon: WrenchIcon, text: "text-signal", stroke: "stroke-signal" },
  warning: { icon: TriangleAlertIcon, text: "text-warning", stroke: "stroke-warning" },
  failed: { icon: OctagonXIcon, text: "text-danger", stroke: "stroke-danger" },
} as const satisfies Record<CheckStatus, unknown>

const NAMES = dictionaries.en.risks.checks.names

export function checkName(t: (key: MessageKey) => string, check: string): string {
  return check in NAMES ? t(`risks.checks.names.${check}` as MessageKey) : check
}

export function statusWord(status: CheckStatus): MessageKey {
  return `risks.checks.status.${status}`
}
