"use client"

import { type ReactNode, useMemo, useState } from "react"
import { toast } from "sonner"
import { ErrorState } from "@/components/states/error-state"
import { MACHINE_KINDS, type MachineKind } from "@/components/three"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { type Catalog, useAddMachine, useCatalog } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"
import { draftErrors, draftFor, draftPayload, type MachineDraft } from "./machine-draft"
import { CapacityField, OperationsField } from "./machine-fields"
import { MachinePreview } from "./machine-preview"

const NO_LIKE = "none"

export interface MachineDialogProps {
  readonly children: ReactNode
  readonly onCreated?: (machineId: string) => void
}

function Form({
  catalog,
  onDone,
}: {
  readonly catalog: Catalog
  readonly onDone: (machineId: string) => void
}) {
  const { t } = useT()
  const add = useAddMachine()
  const [draft, setDraft] = useState<MachineDraft>(() => draftFor("mill", catalog.machines))
  const [touched, setTouched] = useState(false)
  const taken = useMemo(() => new Set(catalog.machines.map((m) => m.machine_id)), [catalog])
  const errors = touched ? draftErrors(draft, taken) : new Set<string>()

  const submit = () => {
    setTouched(true)
    if (draftErrors(draft, taken).size > 0) return
    add.mutate(draftPayload(draft, t(`forms.kind.${draft.kind}`)), {
      onSuccess: (machine) => {
        toast.success(t("forms.machine.created", { id: machine.machine_id }))
        onDone(machine.machine_id)
      },
    })
  }

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative hidden aspect-square well registration overflow-hidden rounded-lg md:block">
        <MachinePreview kind={draft.kind} />
      </div>
      <div className="grid content-start gap-4">
        <Field>
          <FieldLabel>{t("forms.machine.kind")}</FieldLabel>
          <Select
            value={draft.kind}
            onValueChange={(kind) => setDraft(draftFor(kind as MachineKind, catalog.machines))}
          >
            <SelectTrigger className="h-10 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MACHINE_KINDS.map((kind) => (
                <SelectItem key={kind} value={kind}>
                  {t(`forms.kind.${kind}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field data-invalid={errors.has("id")}>
            <FieldLabel htmlFor="machine-id">{t("forms.machine.id")}</FieldLabel>
            <Input
              id="machine-id"
              className="h-10 font-mono"
              value={draft.id}
              aria-invalid={errors.has("id")}
              onChange={(e) => setDraft({ ...draft, id: e.target.value })}
            />
          </Field>
          <Field data-invalid={errors.has("model")}>
            <FieldLabel htmlFor="machine-model">{t("forms.machine.model")}</FieldLabel>
            <Input
              id="machine-model"
              className="h-10"
              placeholder={t("forms.machine.modelPlaceholder")}
              value={draft.model}
              aria-invalid={errors.has("model")}
              onChange={(e) => setDraft({ ...draft, model: e.target.value })}
            />
          </Field>
        </div>
        <CapacityField
          draft={draft}
          errors={errors}
          operations={catalog.operations}
          onChange={setDraft}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field data-invalid={errors.has("toolSlots")}>
            <FieldLabel htmlFor="machine-slots">{t("forms.machine.toolSlots")}</FieldLabel>
            <Input
              id="machine-slots"
              inputMode="numeric"
              className="h-10 font-mono"
              value={draft.toolSlots}
              onChange={(e) => setDraft({ ...draft, toolSlots: e.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="machine-rpm">{t("forms.machine.rpm")}</FieldLabel>
            <Input
              id="machine-rpm"
              inputMode="numeric"
              className="h-10 font-mono"
              value={draft.rpm}
              onChange={(e) => setDraft({ ...draft, rpm: e.target.value })}
            />
          </Field>
        </div>
        <Field>
          <FieldLabel>{t("forms.machine.like")}</FieldLabel>
          <Select
            value={draft.like ?? NO_LIKE}
            onValueChange={(value) => {
              const like = catalog.machines.find((m) => m.machine_id === value) ?? null
              setDraft({
                ...draft,
                like: like?.machine_id ?? null,
                operations: like?.operation_ids ?? draft.operations,
              })
            }}
          >
            <SelectTrigger className="h-10 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_LIKE}>{t("forms.machine.likeNone")}</SelectItem>
              {catalog.machines.map((machine) => (
                <SelectItem key={machine.machine_id} value={machine.machine_id}>
                  {machine.machine_id} {machine.model}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>{t("forms.machine.likeHint")}</FieldDescription>
        </Field>
        <OperationsField
          draft={draft}
          errors={errors}
          operations={catalog.operations}
          onChange={setDraft}
        />
        {add.isError && (
          <p role="alert" className="text-sm text-destructive">
            {t(errorKey(add.error))}
          </p>
        )}
        <DialogFooter>
          <Button size="lg" onClick={submit} disabled={add.isPending} aria-busy={add.isPending}>
            {add.isPending && <Spinner />}
            {t("forms.machine.submit")}
          </Button>
        </DialogFooter>
      </div>
    </div>
  )
}

export function MachineDialog({ children, onCreated }: MachineDialogProps) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const catalog = useCatalog()
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t("forms.machine.title")}</DialogTitle>
          <DialogDescription>{t("forms.machine.description")}</DialogDescription>
        </DialogHeader>
        {catalog.data === undefined ? (
          catalog.isError ? (
            <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} compact />
          ) : (
            <div className="grid h-64 place-items-center">
              <Spinner />
            </div>
          )
        ) : (
          open && (
            <Form
              catalog={catalog.data}
              onDone={(machineId) => {
                setOpen(false)
                onCreated?.(machineId)
              }}
            />
          )
        )}
      </DialogContent>
    </Dialog>
  )
}
