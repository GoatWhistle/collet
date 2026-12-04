import { useState } from "react"
import {
  type Availability,
  AvailabilitySwitches,
  type SwitchMachine,
  useParseAvailability,
  useRerun,
} from "@/entities/run"
import { useErrorText, useTranslation } from "@/shared/i18n"
import { Button, Card, ErrorState, FileDrop } from "@/shared/ui"
import styles from "./condition-change.module.css"

export interface ConditionChangeProps {
  readonly runId: string
  readonly machines: readonly SwitchMachine[]
  readonly current: Availability
  readonly onRerun: (runId: string) => void
}

export function ConditionChange({ runId, machines, current, onRerun }: ConditionChangeProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const rerun = useRerun()
  const parse = useParseAvailability()
  const [value, setValue] = useState<Availability>(current)
  const [file, setFile] = useState<File | null>(null)
  const changed = machines.some((m) => (value[m.id] ?? true) !== (current[m.id] ?? true))
  const loadFile = (next: File | null) => {
    setFile(next)
    if (next === null) return
    parse.mutate(next, { onSuccess: (parsed) => setValue({ ...value, ...parsed.availability }) })
  }
  const failure = rerun.error ?? parse.error
  return (
    <Card title={t("run:change.title")} description={t("run:change.description")}>
      <div className={styles.body}>
        <AvailabilitySwitches machines={machines} value={value} onChange={setValue} />
        <FileDrop
          label={t("run:change.file")}
          hint={t("run:change.fileHint")}
          accept=".csv"
          file={file}
          onChange={loadFile}
        />
        <Button
          icon="compare"
          pending={rerun.isPending}
          disabled={!changed}
          onClick={() =>
            rerun.mutate(
              { runId, availability: value },
              { onSuccess: (created) => onRerun(created.run_id) },
            )
          }
        >
          {t("run:change.submit")}
        </Button>
        {failure === null ? null : <ErrorState title={errorText(failure)} />}
      </div>
    </Card>
  )
}
