"use client"

import { TriangleAlertIcon, UploadIcon } from "lucide-react"
import { motion } from "motion/react"
import { useState } from "react"
import { FileDrop } from "@/components/forms/file-drop"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useUploadPart } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"

export interface PartUploadProps {
  readonly onDone: (partId: string, hasTask: boolean) => void
  readonly onCancel: () => void
}

export function PartUpload({ onDone, onCancel }: PartUploadProps) {
  const { t } = useT()
  const upload = useUploadPart()
  const [step, setStep] = useState<File | null>(null)
  const [requirements, setRequirements] = useState<File | null>(null)
  const [designation, setDesignation] = useState("")
  const [touched, setTouched] = useState(false)

  const submit = () => {
    setTouched(true)
    if (step === null || requirements === null) return
    upload.mutate(
      { step, requirements, task: null, designation: designation.trim() || null },
      { onSuccess: (part) => onDone(part.part_id, part.has_task) },
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
      className="grid gap-5"
    >
      <div className="grid gap-1">
        <h3 className="font-medium">{t("wizard.upload.title")}</h3>
        <p className="text-sm text-muted-foreground">{t("wizard.upload.hint")}</p>
      </div>
      <FileDrop
        label={t("wizard.upload.step")}
        hint={t("wizard.upload.stepHint")}
        accept=".step,.stp"
        file={step}
        onChange={setStep}
        invalid={touched && step === null}
      />
      <FileDrop
        label={t("wizard.upload.requirements")}
        hint={t("wizard.upload.requirementsHint")}
        accept=".csv"
        file={requirements}
        onChange={setRequirements}
        invalid={touched && requirements === null}
      />
      <div className="grid gap-2">
        <label htmlFor="wizard-designation" className="flex gap-2 text-sm font-medium">
          {t("wizard.upload.designation")}
          <span className="font-normal text-muted-foreground">{t("wizard.upload.optional")}</span>
        </label>
        <Input
          id="wizard-designation"
          className="h-11 font-mono"
          placeholder={t("wizard.upload.designationPlaceholder")}
          value={designation}
          onChange={(event) => setDesignation(event.target.value)}
        />
      </div>
      {upload.isError && (
        <p role="alert" className="flex items-start gap-2 text-sm text-danger">
          <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t(errorKey(upload.error))}
        </p>
      )}
      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" className="h-11 px-4" onClick={onCancel}>
          {t("wizard.upload.cancel")}
        </Button>
        <Button
          type="button"
          className="h-11 px-5"
          onClick={submit}
          disabled={upload.isPending}
          aria-busy={upload.isPending}
        >
          {upload.isPending ? <Spinner /> : <UploadIcon />}
          {t("wizard.upload.submit")}
        </Button>
      </div>
    </motion.div>
  )
}
