"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { CatalogOperation } from "@/lib/api"
import { useT } from "@/lib/i18n"
import type { MachineDraft } from "./machine-draft"

export interface DraftFieldsProps {
  readonly draft: MachineDraft
  readonly errors: ReadonlySet<string>
  readonly operations: readonly CatalogOperation[]
  readonly onChange: (draft: MachineDraft) => void
}

export function CapacityField({ draft, errors, onChange }: DraftFieldsProps) {
  const { t } = useT()
  return (
    <Field data-invalid={errors.has("capacity")}>
      <FieldLabel>{t("forms.machine.capacity")}</FieldLabel>
      <div className="grid grid-cols-3 gap-2">
        {(["X", "Y", "Z"] as const).map((axis, index) => (
          <div key={axis} className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-xs text-muted-foreground">
              {axis}
            </span>
            <Input
              inputMode="decimal"
              aria-label={`${t("forms.machine.capacity")} ${axis}`}
              aria-invalid={errors.has("capacity")}
              className="h-10 pl-8 font-mono"
              value={draft.capacity[index]}
              onChange={(event) => {
                const capacity = [...draft.capacity] as [string, string, string]
                capacity[index] = event.target.value
                onChange({ ...draft, capacity })
              }}
            />
          </div>
        ))}
      </div>
    </Field>
  )
}

export function OperationsField({ draft, errors, operations, onChange }: DraftFieldsProps) {
  const { t } = useT()
  const toggle = (id: string, on: boolean) =>
    onChange({
      ...draft,
      operations: on ? [...draft.operations, id] : draft.operations.filter((item) => item !== id),
    })
  return (
    <Field data-invalid={errors.has("operations")}>
      <FieldLabel>{t("forms.machine.operations")}</FieldLabel>
      <div className="grid max-h-48 gap-1 well overflow-y-auto rounded-md p-2 sm:grid-cols-2">
        {operations.map((operation) => (
          <div
            key={operation.operation_id}
            className="flex min-h-10 items-center gap-2.5 rounded-sm px-2 text-sm transition-colors duration-(--duration-fast) hover:bg-surface-3/70"
          >
            <Checkbox
              id={`op-${operation.operation_id}`}
              checked={draft.operations.includes(operation.operation_id)}
              onCheckedChange={(on) => toggle(operation.operation_id, on === true)}
            />
            <label
              htmlFor={`op-${operation.operation_id}`}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2"
            >
              <span className="font-mono text-xs text-muted-foreground">
                {operation.operation_id}
              </span>
              <span className="truncate">{operation.name}</span>
            </label>
          </div>
        ))}
      </div>
      {draft.like !== null && <FieldDescription>{t("forms.machine.likeHint")}</FieldDescription>}
    </Field>
  )
}
