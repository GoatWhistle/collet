import type { Formatters, useTranslation } from "@/shared/i18n"
import type { DataColumn } from "@/shared/ui"
import type { useCatalog } from "../reference.queries"

export type CatalogData = NonNullable<ReturnType<typeof useCatalog>["data"]>

interface Schemas {
  readonly MachineSchema: CatalogData["machines"][number]
  readonly OperationSchema: CatalogData["operations"][number]
  readonly TransitionSchema: CatalogData["transitions"][number]
  readonly ResourceSchema: CatalogData["resources"][number]
  readonly CuttingModeSchema: CatalogData["modes"][number]
  readonly NormSchema: CatalogData["norms"][number]
  readonly FeatureRuleSchema: CatalogData["rules"][number]
}

type TFunction = ReturnType<typeof useTranslation>["t"]

export type CatalogTableId =
  | "machines"
  | "operations"
  | "transitions"
  | "resources"
  | "modes"
  | "norms"
  | "rules"

const list = (items: readonly string[]) => items.join(", ")

function range(t: TFunction, pair: readonly number[] | null, digits: (value: number) => string) {
  if (pair === null || pair.length < 2) return ""
  return t("reference:value.range", { from: digits(pair[0] ?? 0), to: digits(pair[1] ?? 0) })
}

function optional(format: Formatters, value: number | null, digits = 0): string {
  return value === null ? "" : format.number(value, digits)
}

export function machineColumns(t: TFunction, format: Formatters) {
  const columns: readonly DataColumn<Schemas["MachineSchema"]>[] = [
    { key: "id", header: t("reference:column.id"), mono: true, render: (r) => r.machine_id },
    { key: "model", header: t("reference:column.model"), render: (r) => r.model },
    { key: "type", header: t("reference:column.equipmentType"), render: (r) => r.equipment_type },
    {
      key: "available",
      header: t("reference:column.available"),
      render: (r) => t(r.available ? "reference:value.yes" : "reference:value.no"),
    },
    {
      key: "ops",
      header: t("reference:column.operations"),
      mono: true,
      render: (r) => list(r.operation_ids),
    },
    {
      key: "capacity",
      header: t("reference:column.capacity"),
      numeric: true,
      render: (r) => r.capacity_mm.map((v) => format.number(v, 0)).join(" × "),
    },
    {
      key: "rpm",
      header: t("reference:column.maxRpm"),
      numeric: true,
      render: (r) => optional(format, r.max_spindle_rpm),
    },
    {
      key: "feed",
      header: t("reference:column.maxFeed"),
      numeric: true,
      render: (r) => optional(format, r.max_feed_mm_min),
    },
    { key: "constraints", header: t("reference:column.constraints"), render: (r) => r.constraints },
  ]
  return columns
}

export function operationColumns(t: TFunction, format: Formatters) {
  const columns: readonly DataColumn<Schemas["OperationSchema"]>[] = [
    { key: "id", header: t("reference:column.id"), mono: true, render: (r) => r.operation_id },
    { key: "name", header: t("reference:column.name"), render: (r) => r.name },
    { key: "method", header: t("reference:column.method"), render: (r) => r.method },
    {
      key: "machines",
      header: t("reference:column.machines"),
      mono: true,
      render: (r) => list(r.machine_ids),
    },
    {
      key: "transitions",
      header: t("reference:column.transitions"),
      mono: true,
      render: (r) => list(r.transition_ids),
    },
    { key: "control", header: t("reference:column.control"), render: (r) => r.control },
    {
      key: "setup",
      header: t("reference:column.setup"),
      numeric: true,
      render: (r) => format.number(r.setup_min, 1),
    },
    {
      key: "piece",
      header: t("reference:column.piece"),
      numeric: true,
      render: (r) => format.number(r.piece_min, 1),
    },
  ]
  return columns
}

export function transitionColumns(t: TFunction) {
  const columns: readonly DataColumn<Schemas["TransitionSchema"]>[] = [
    { key: "id", header: t("reference:column.id"), mono: true, render: (r) => r.transition_id },
    {
      key: "op",
      header: t("reference:column.operation"),
      mono: true,
      render: (r) => r.operation_id,
    },
    { key: "action", header: t("reference:column.action"), render: (r) => r.action },
    { key: "tool", header: t("reference:column.tool"), mono: true, render: (r) => r.tool_id ?? "" },
    {
      key: "workholding",
      header: t("reference:column.fixtures"),
      mono: true,
      render: (r) => list(r.workholding_ids),
    },
    {
      key: "mode",
      header: t("reference:column.mode"),
      mono: true,
      render: (r) => r.cutting_mode_id ?? "",
    },
  ]
  return columns
}

export function resourceColumns(t: TFunction, format: Formatters) {
  const columns: readonly DataColumn<Schemas["ResourceSchema"]>[] = [
    { key: "id", header: t("reference:column.id"), mono: true, render: (r) => r.resource_id },
    { key: "category", header: t("reference:column.category"), render: (r) => r.category },
    { key: "description", header: t("reference:column.description"), render: (r) => r.description },
    {
      key: "diameter",
      header: t("reference:column.diameter"),
      numeric: true,
      render: (r) => optional(format, r.diameter_mm, 1),
    },
    {
      key: "length",
      header: t("reference:column.length"),
      numeric: true,
      render: (r) => optional(format, r.work_length_mm, 1),
    },
    {
      key: "machines",
      header: t("reference:column.machines"),
      mono: true,
      render: (r) => list(r.machine_ids),
    },
  ]
  return columns
}

export function modeColumns(t: TFunction, format: Formatters) {
  const columns: readonly DataColumn<Schemas["CuttingModeSchema"]>[] = [
    { key: "id", header: t("reference:column.id"), mono: true, render: (r) => r.cutting_mode_id },
    { key: "material", header: t("reference:column.material"), render: (r) => r.material },
    { key: "tool", header: t("reference:column.tool"), mono: true, render: (r) => r.tool_id },
    {
      key: "machines",
      header: t("reference:column.machines"),
      mono: true,
      render: (r) => list(r.machine_ids),
    },
    {
      key: "rpm",
      header: t("reference:column.rpm"),
      numeric: true,
      render: (r) => range(t, r.rpm, (v) => format.number(v, 0)),
    },
    {
      key: "feed",
      header: t("reference:column.feed"),
      numeric: true,
      render: (r) => range(t, r.feed, (v) => format.number(v, 0)),
    },
    {
      key: "depth",
      header: t("reference:column.depth"),
      numeric: true,
      render: (r) => range(t, r.depth, (v) => format.number(v, 2)),
    },
  ]
  return columns
}

export function normColumns(t: TFunction) {
  const columns: readonly DataColumn<Schemas["NormSchema"]>[] = [
    { key: "id", header: t("reference:column.id"), mono: true, render: (r) => r.norm_id },
    { key: "section", header: t("reference:column.section"), render: (r) => r.section },
    { key: "text", header: t("reference:column.text"), render: (r) => r.text },
  ]
  return columns
}

export function ruleColumns(t: TFunction) {
  const columns: readonly DataColumn<Schemas["FeatureRuleSchema"]>[] = [
    { key: "id", header: t("reference:column.id"), mono: true, render: (r) => r.rule_id },
    { key: "type", header: t("reference:column.featureType"), render: (r) => r.feature_type },
    {
      key: "precise",
      header: t("reference:column.precisionOnly"),
      render: (r) => t(r.precision_only ? "reference:value.yes" : "reference:value.no"),
    },
    {
      key: "ops",
      header: t("reference:column.operations"),
      mono: true,
      render: (r) => list(r.operation_ids),
    },
    { key: "why", header: t("reference:column.rationale"), render: (r) => r.rationale },
  ]
  return columns
}
