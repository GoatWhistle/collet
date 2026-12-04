import { type RouteBriefing as Briefing, useCreateBriefing, useRunBriefing } from "@/entities/run"
import { useErrorText, useFormatters, useTranslation } from "@/shared/i18n"
import { Button, Card, ErrorState, Skeleton, StatusBadge } from "@/shared/ui"
import styles from "./route-briefing.module.css"

export interface RouteBriefingProps {
  readonly runId: string
}

function Request({ runId }: RouteBriefingProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const create = useCreateBriefing(runId)
  return (
    <div className={styles.body}>
      <Button icon="run" pending={create.isPending} onClick={() => create.mutate()}>
        {t("run:briefing.create")}
      </Button>
      {create.isPending ? <p className={styles.meta}>{t("run:briefing.pending")}</p> : null}
      {create.isError ? (
        <ErrorState title={errorText(create.error)} onRetry={() => create.mutate()} />
      ) : null}
    </div>
  )
}

function Reading({ briefing }: { readonly briefing: Briefing }) {
  const { t } = useTranslation()
  const format = useFormatters()
  return (
    <div className={styles.body}>
      <p className={styles.summary} lang="ru">
        {briefing.summary}
      </p>
      {briefing.attention.length > 0 ? (
        <ul className={styles.attention} aria-label={t("run:briefing.attention")}>
          {briefing.attention.map((item) => (
            <li key={item} className={styles.item}>
              <StatusBadge tone="warning" label={t("run:briefing.attention")} />
              <span lang="ru">{item}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className={styles.meta}>
        {t("run:briefing.source", {
          model: briefing.model,
          date: format.dateTime(briefing.created_at),
        })}
      </p>
    </div>
  )
}

export function RouteBriefing({ runId }: RouteBriefingProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const stored = useRunBriefing(runId)
  const briefing = stored.data?.briefing ?? null
  return (
    <Card
      title={t("run:briefing.title")}
      description={briefing === null ? t("run:briefing.description") : undefined}
      aria-live="polite"
    >
      {stored.isError ? (
        <ErrorState title={errorText(stored.error)} onRetry={() => void stored.refetch()} />
      ) : stored.data === undefined ? (
        <Skeleton shape="block" />
      ) : briefing === null ? (
        <Request runId={runId} />
      ) : (
        <Reading briefing={briefing} />
      )}
    </Card>
  )
}
