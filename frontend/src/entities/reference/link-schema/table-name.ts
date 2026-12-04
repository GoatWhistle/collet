import type { useTranslation } from "@/shared/i18n"

type TFunction = ReturnType<typeof useTranslation>["t"]

const TABLES = new Set([
  "requirements",
  "task",
  "machines",
  "operations",
  "transitions",
  "resources",
  "modes",
  "readings",
  "events",
  "availability",
  "feature_rules",
])

export function tableName(t: TFunction, name: string): string {
  return TABLES.has(name) ? t(`reference:table.${name}` as "reference:table.task") : name
}
