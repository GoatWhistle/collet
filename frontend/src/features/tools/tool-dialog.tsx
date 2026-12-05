"use client"

import { PlusIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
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
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { type Catalog, useAddResource } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"
import { draftErrors, draftFor, draftPayload, type ToolDraft } from "./tool-draft"
import { FAMILIES, type Family } from "./tool-family"

function Form({
  catalog,
  onDone,
}: {
  readonly catalog: Catalog
  readonly onDone: (id: string) => void
}) {
  const { t } = useT()
  const add = useAddResource()
  const [draft, setDraft] = useState<ToolDraft>(() => draftFor("cutting", catalog))
  const [touched, setTouched] = useState(false)
  const errors = touched ? draftErrors(draft, catalog) : new Set<string>()
  const set = (patch: Partial<ToolDraft>) => setDraft({ ...draft, ...patch })

  const submit = () => {
    setTouched(true)
    if (draftErrors(draft, catalog).size > 0) return
    add.mutate(draftPayload(draft, catalog, t(`tools.family.${draft.family}`)), {
      onSuccess: (tool) => {
        toast.success(t("tools.dialog.created", { id: tool.resource_id }))
        onDone(tool.resource_id)
      },
    })
  }

  return (
    <div className="grid gap-5">
      <Field>
        <FieldLabel>{t("tools.dialog.family")}</FieldLabel>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={1}
          value={draft.family}
          onValueChange={(value) =>
            value !== "" && setDraft(draftFor(value as Family, catalog, draft.machines))
          }
          className="grid w-full grid-cols-2 sm:grid-cols-4"
        >
          {FAMILIES.map((family) => (
            <ToggleGroupItem key={family} value={family} className="h-11">
              {t(`tools.family.${family}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      <div className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-3">
        <Field data-invalid={errors.has("code")}>
          <FieldLabel htmlFor="tool-code">{t("tools.dialog.code")}</FieldLabel>
          <Input
            id="tool-code"
            className="h-11 font-mono"
            value={draft.code}
            aria-invalid={errors.has("code")}
            onChange={(e) => set({ code: e.target.value })}
          />
        </Field>
        <Field data-invalid={errors.has("text")}>
          <FieldLabel htmlFor="tool-text">{t("tools.dialog.text")}</FieldLabel>
          <Input
            id="tool-text"
            className="h-11"
            placeholder={t("tools.dialog.textPlaceholder")}
            value={draft.text}
            aria-invalid={errors.has("text")}
            onChange={(e) => set({ text: e.target.value })}
          />
        </Field>
      </div>
      {draft.family === "cutting" && (
        <div className="grid grid-cols-2 gap-3">
          <Field data-invalid={errors.has("diameter")}>
            <FieldLabel htmlFor="tool-diameter">{t("tools.dialog.diameter")}</FieldLabel>
            <Input
              id="tool-diameter"
              inputMode="decimal"
              className="h-11 font-mono"
              value={draft.diameter}
              aria-invalid={errors.has("diameter")}
              onChange={(e) => set({ diameter: e.target.value })}
            />
          </Field>
          <Field data-invalid={errors.has("length")}>
            <FieldLabel htmlFor="tool-length">{t("tools.dialog.length")}</FieldLabel>
            <Input
              id="tool-length"
              inputMode="decimal"
              className="h-11 font-mono"
              value={draft.length}
              aria-invalid={errors.has("length")}
              onChange={(e) => set({ length: e.target.value })}
            />
          </Field>
        </div>
      )}
      <Field>
        <FieldLabel>{t("tools.dialog.machines")}</FieldLabel>
        <ToggleGroup
          type="multiple"
          variant="outline"
          spacing={1}
          value={[...draft.machines]}
          onValueChange={(machines) => set({ machines })}
          className="flex w-full flex-wrap justify-start"
        >
          {catalog.machines.map((machine) => (
            <ToggleGroupItem
              key={machine.machine_id}
              value={machine.machine_id}
              className="h-11 min-w-16 font-mono data-[state=on]:border-signal data-[state=on]:bg-signal/10 data-[state=on]:text-signal-ink"
            >
              {machine.machine_id}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      {touched && errors.size > 0 && (
        <p role="alert" className="text-sm text-destructive">
          {t("tools.dialog.invalid")}
        </p>
      )}
      {add.isError && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorKey(add.error))}
        </p>
      )}
      <DialogFooter>
        <Button
          size="lg"
          className="h-11 px-5"
          onClick={submit}
          disabled={add.isPending}
          aria-busy={add.isPending}
        >
          {add.isPending ? <Spinner /> : <PlusIcon />}
          {t("tools.dialog.submit")}
        </Button>
      </DialogFooter>
    </div>
  )
}

export function ToolDialog({
  catalog,
  onCreated,
}: {
  readonly catalog: Catalog
  readonly onCreated: (id: string) => void
}) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="lg" className="h-11 px-4">
          <PlusIcon />
          {t("tools.add")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("tools.dialog.title")}</DialogTitle>
          <DialogDescription>{t("tools.dialog.description")}</DialogDescription>
        </DialogHeader>
        {open && (
          <Form
            catalog={catalog}
            onDone={(id) => {
              setOpen(false)
              onCreated(id)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
