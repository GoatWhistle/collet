"use client"

import { UploadIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { FileDrop } from "@/components/forms/file-drop"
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
import { Spinner } from "@/components/ui/spinner"
import { useUploadPart } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"

function Form({ onDone }: { readonly onDone: (id: string) => void }) {
  const { t } = useT()
  const upload = useUploadPart()
  const [step, setStep] = useState<File | null>(null)
  const [requirements, setRequirements] = useState<File | null>(null)
  const [task, setTask] = useState<File | null>(null)
  const [designation, setDesignation] = useState("")
  const [touched, setTouched] = useState(false)
  const missing = step === null || requirements === null

  const submit = () => {
    setTouched(true)
    if (step === null || requirements === null) return
    upload.mutate(
      { step, requirements, task, designation: designation.trim() || null },
      {
        onSuccess: (part) => {
          toast.success(t("parts.upload.done", { name: part.designation }))
          onDone(part.part_id)
        },
      },
    )
  }

  return (
    <div className="grid gap-5">
      <FileDrop
        label={t("parts.upload.step")}
        accept=".step,.stp"
        hint={t("parts.upload.stepHint")}
        file={step}
        onChange={setStep}
        invalid={touched && step === null}
      />
      <FileDrop
        label={t("parts.upload.requirements")}
        accept=".csv"
        hint={t("parts.upload.requirementsHint")}
        file={requirements}
        onChange={setRequirements}
        invalid={touched && requirements === null}
      />
      <FileDrop
        label={t("parts.upload.task")}
        accept=".docx"
        hint={t("parts.upload.taskHint")}
        file={task}
        onChange={setTask}
      />
      <Field>
        <FieldLabel htmlFor="part-designation">{t("parts.upload.designation")}</FieldLabel>
        <Input
          id="part-designation"
          className="h-11 font-mono"
          value={designation}
          onChange={(event) => setDesignation(event.target.value)}
        />
        <FieldDescription>{t("parts.upload.designationHint")}</FieldDescription>
      </Field>
      {touched && missing && (
        <p role="alert" className="text-sm text-destructive">
          {t("parts.upload.missing")}
        </p>
      )}
      {upload.isError && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorKey(upload.error))}
        </p>
      )}
      <DialogFooter>
        <Button
          size="lg"
          className="h-11 px-5"
          onClick={submit}
          disabled={upload.isPending}
          aria-busy={upload.isPending}
        >
          {upload.isPending ? <Spinner /> : <UploadIcon />}
          {t("parts.upload.submit")}
        </Button>
      </DialogFooter>
    </div>
  )
}

export function UploadDialog({ onCreated }: { readonly onCreated: (id: string) => void }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="lg" className="h-11 px-4">
          <UploadIcon />
          {t("parts.upload.open")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("parts.upload.title")}</DialogTitle>
          <DialogDescription>{t("parts.upload.description")}</DialogDescription>
        </DialogHeader>
        {open && (
          <Form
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
