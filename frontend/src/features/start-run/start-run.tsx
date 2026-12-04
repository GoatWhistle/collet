import { useState } from "react"
import {
  type Availability,
  AvailabilitySwitches,
  type RunMode,
  useDemoParts,
  useStartDemoRun,
  useUploadRun,
} from "@/entities/run"
import { useErrorText, useTranslation } from "@/shared/i18n"
import { Button, Card, ErrorState, Segmented, Skeleton, Switch } from "@/shared/ui"
import styles from "./start-run.module.css"
import { UploadForm } from "./upload-form"
import { useMachineOptions } from "./use-machine-options"

export interface StartRunProps {
  readonly onStarted: (runId: string) => void
}

type Mode = "demo" | "upload"

function changedOnly(value: Availability, defaults: Availability): Availability {
  return Object.fromEntries(Object.entries(value).filter(([id, on]) => defaults[id] !== on))
}

export function StartRun({ onStarted }: StartRunProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const parts = useDemoParts()
  const demo = useStartDemoRun()
  const upload = useUploadRun()
  const { machines, defaults } = useMachineOptions()
  const [mode, setMode] = useState<Mode>("demo")
  const [part, setPart] = useState<string | null>(null)
  const [availability, setAvailability] = useState<Availability>({})
  const [ask, setAsk] = useState(true)
  const runMode: RunMode = ask ? "interactive" : "auto"
  const chosen = part ?? parts.data?.parts[0] ?? null
  const startDemo = () => {
    if (chosen === null) return
    demo.mutate(
      {
        part: chosen,
        availability: changedOnly({ ...defaults, ...availability }, defaults),
        mode: runMode,
      },
      { onSuccess: (created) => onStarted(created.run_id) },
    )
  }
  const failure = mode === "demo" ? demo.error : upload.error
  return (
    <Card title={t("run:start.title")} description={t("run:start.description")}>
      <Segmented
        label={t("run:start.mode")}
        value={mode}
        onChange={setMode}
        options={[
          { value: "demo", label: t("run:start.demo") },
          { value: "upload", label: t("run:start.upload") },
        ]}
      />
      <Switch
        checked={ask}
        onChange={setAsk}
        label={t("run:start.ask")}
        hint={t(ask ? "run:start.askOn" : "run:start.askOff")}
      />
      {mode === "demo" ? (
        <div className={styles.form}>
          {parts.isPending ? <Skeleton lines={1} /> : null}
          {parts.isError ? (
            <ErrorState title={errorText(parts.error)} onRetry={() => void parts.refetch()} />
          ) : null}
          {parts.data === undefined || chosen === null ? null : (
            <Segmented
              label={t("run:start.part")}
              value={chosen}
              onChange={setPart}
              options={parts.data.parts.map((p) => ({ value: p, label: p.toUpperCase() }))}
            />
          )}
          <AvailabilitySwitches
            machines={machines}
            value={{ ...defaults, ...availability }}
            onChange={setAvailability}
          />
          <Button
            icon="run"
            pending={demo.isPending}
            disabled={chosen === null}
            onClick={startDemo}
          >
            {t("run:start.submit")}
          </Button>
        </div>
      ) : (
        <UploadForm
          pending={upload.isPending}
          onSubmit={(files) =>
            upload.mutate(
              { ...files, mode: runMode },
              { onSuccess: (created) => onStarted(created.run_id) },
            )
          }
        />
      )}
      {failure === null ? null : <ErrorState title={errorText(failure)} />}
    </Card>
  )
}
