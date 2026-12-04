import { useState } from "react"
import type { UploadFiles } from "@/entities/run"
import { useTranslation } from "@/shared/i18n"
import { Button, FileDrop } from "@/shared/ui"
import styles from "./start-run.module.css"

export interface UploadFormProps {
  readonly pending: boolean
  readonly onSubmit: (files: Omit<UploadFiles, "mode">) => void
}

export function UploadForm({ pending, onSubmit }: UploadFormProps) {
  const { t } = useTranslation()
  const [step, setStep] = useState<File | null>(null)
  const [requirements, setRequirements] = useState<File | null>(null)
  const [task, setTask] = useState<File | null>(null)
  const [readings, setReadings] = useState<File | null>(null)
  const [availability, setAvailability] = useState<File | null>(null)
  const ready = step !== null && requirements !== null && task !== null
  return (
    <div className={styles.form}>
      <div className={styles.files}>
        <FileDrop
          label={t("run:start.step")}
          hint={t("run:start.stepHint")}
          accept=".step,.stp"
          file={step}
          onChange={setStep}
        />
        <FileDrop
          label={t("run:start.requirements")}
          hint={t("run:start.requirementsHint")}
          accept=".csv"
          file={requirements}
          onChange={setRequirements}
        />
        <FileDrop
          label={t("run:start.task")}
          hint={t("run:start.taskHint")}
          accept=".docx"
          file={task}
          onChange={setTask}
        />
        <FileDrop
          label={t("run:start.readings")}
          hint={t("run:start.optional")}
          accept=".csv"
          file={readings}
          onChange={setReadings}
        />
        <FileDrop
          label={t("run:start.availabilityFile")}
          hint={t("run:start.optional")}
          accept=".csv"
          file={availability}
          onChange={setAvailability}
        />
      </div>
      <Button
        icon="run"
        pending={pending}
        disabled={!ready}
        onClick={() => {
          if (step !== null && requirements !== null && task !== null)
            onSubmit({ step, requirements, task, readings, availability })
        }}
      >
        {t("run:start.submit")}
      </Button>
    </div>
  )
}
