import { type Decision, useAnswerDecision } from "@/entities/run"
import { useErrorText, useTranslation } from "@/shared/i18n"
import { Card, ErrorState, Spinner, StatusBadge, type StatusTone, Tile } from "@/shared/ui"
import styles from "./decision-panel.module.css"

export interface DecisionPanelProps {
  readonly runId: string
  readonly decisions: readonly Decision[]
}

type State = "pending" | "engineer" | "default"

const TONE: Readonly<Record<State, StatusTone>> = {
  pending: "warning",
  engineer: "success",
  default: "neutral",
}

function stateOf(decision: Decision): State {
  if (decision.chosen === null) return "pending"
  return decision.chosen_by === "engineer" ? "engineer" : "default"
}

interface ItemProps {
  readonly decision: Decision
  readonly busy: string | null
  readonly onChoose: (decisionId: string, optionId: string) => void
}

function DecisionItem({ decision, busy, onChoose }: ItemProps) {
  const { t } = useTranslation()
  const state = stateOf(decision)
  return (
    <li className={styles.item}>
      <StatusBadge tone={TONE[state]} label={t(`run:decisions.state.${state}`)} />
      <p className={styles.question} lang="ru">
        {decision.question}
      </p>
      <div className={styles.options}>
        {decision.options.map((option) => {
          const chosen = decision.chosen === option.option_id
          const key = `${decision.decision_id}/${option.option_id}`
          return (
            <Tile
              key={option.option_id}
              pressed={chosen}
              onClick={
                busy === null && !chosen
                  ? () => onChoose(decision.decision_id, option.option_id)
                  : undefined
              }
            >
              <span className={styles.label} lang="ru">
                {option.label}
              </span>
              <span className={styles.hint}>
                {busy === key ? <Spinner label={t("run:decisions.applying")} /> : null}
                {chosen ? t("run:decisions.chosen") : null}
                {!chosen && option.recommended ? t("run:decisions.recommended") : null}
              </span>
            </Tile>
          )
        })}
      </div>
    </li>
  )
}

export function DecisionPanel({ runId, decisions }: DecisionPanelProps) {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const answer = useAnswerDecision(runId)
  const waiting = decisions.some((d) => d.chosen === null)
  const busy = answer.isPending
    ? `${answer.variables.decisionId}/${answer.variables.optionId}`
    : null
  if (decisions.length === 0) return null
  return (
    <Card
      title={t(waiting ? "run:decisions.waitingTitle" : "run:decisions.title")}
      description={t(waiting ? "run:decisions.waitingHint" : "run:decisions.hint")}
      aria-live="polite"
    >
      <ol className={styles.list}>
        {decisions.map((decision) => (
          <DecisionItem
            key={decision.decision_id}
            decision={decision}
            busy={busy}
            onChoose={(decisionId, optionId) => answer.mutate({ decisionId, optionId })}
          />
        ))}
      </ol>
      {answer.isError ? (
        <ErrorState title={errorText(answer.error)} onRetry={() => answer.reset()} />
      ) : null}
    </Card>
  )
}
