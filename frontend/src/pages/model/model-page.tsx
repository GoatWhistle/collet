import { useState } from "react"
import {
  MetricsPanel,
  ReadingsCharts,
  TestPoints,
  useForecastModel,
  useReadings,
  useTrainModel,
  WeightsTable,
} from "@/entities/forecast"
import { useDocumentTitle, useErrorText, useFormatters, useTranslation } from "@/shared/i18n"
import { Button, Card, ErrorState, PageHeader, Segmented, Skeleton } from "@/shared/ui"
import styles from "./model-page.module.css"

function ReadingsPanel({ machines }: { readonly machines: readonly string[] }) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const [picked, setPicked] = useState<string | null>(null)
  const machine = picked ?? machines[0] ?? ""
  const readings = useReadings(machine)
  return (
    <Card
      title={t("model:readings.title")}
      description={t("model:readings.description")}
      actions={
        <Segmented
          label={t("model:readings.machine")}
          options={machines.map((id) => ({ value: id, label: id }))}
          value={machine}
          onChange={setPicked}
        />
      }
    >
      {readings.isPending ? (
        <Skeleton shape="block" />
      ) : readings.isError ? (
        <ErrorState
          title={t("model:error")}
          description={errorText(readings.error)}
          onRetry={() => void readings.refetch()}
          retryPending={readings.isFetching}
        />
      ) : (
        <ReadingsCharts readings={readings.data.readings} events={readings.data.events} />
      )}
    </Card>
  )
}

export function ModelPage() {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const format = useFormatters()
  useDocumentTitle(t("model:title"))
  const model = useForecastModel()
  const train = useTrainModel()
  const retrain = (
    <Button
      variant="secondary"
      icon="refresh"
      pending={train.isPending}
      onClick={() => train.mutate()}
    >
      {t("model:retrain")}
    </Button>
  )
  if (model.isPending)
    return (
      <div className={styles.page}>
        <PageHeader title={t("model:title")} description={t("model:description")} />
        <Skeleton shape="block" />
        <Skeleton lines={6} />
      </div>
    )
  if (model.isError)
    return (
      <div className={styles.page}>
        <PageHeader
          title={t("model:title")}
          description={t("model:description")}
          actions={retrain}
        />
        <ErrorState
          title={t("model:error")}
          description={errorText(model.error)}
          onRetry={() => void model.refetch()}
          retryPending={model.isFetching}
        />
      </div>
    )
  const data = model.data
  const machines = [...new Set(data.test_points.map((point) => point.machine_id))].sort()
  return (
    <div className={styles.page}>
      <PageHeader
        title={t("model:title")}
        description={t("model:version", {
          version: data.version,
          trained: format.dateTime(data.trained_at),
        })}
        actions={retrain}
      />
      {train.isError ? (
        <ErrorState title={t("model:trainError")} description={errorText(train.error)} />
      ) : null}
      <Card title={t("model:metrics.title")} description={t("model:metrics.description")}>
        <MetricsPanel metrics={data.metrics} />
      </Card>
      <div className={styles.split}>
        <Card title={t("model:weights.title")} description={t("model:weights.description")}>
          <WeightsTable weights={data.weights} />
        </Card>
        <Card title={t("model:points.title")} description={t("model:points.description")}>
          <TestPoints points={data.test_points} threshold={data.metrics.threshold} />
        </Card>
      </div>
      <ReadingsPanel machines={machines} />
    </div>
  )
}
