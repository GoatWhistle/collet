"use client"

import { CircleHelpIcon, SparklesIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { type RunReport, useAnswerDecision } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"

type Decision = RunReport["decisions"][number]

export function DecisionCard({
  runId,
  decision,
}: {
  readonly runId: string
  readonly decision: Decision
}) {
  const { t } = useT()
  const answer = useAnswerDecision(runId)
  const pending = answer.isPending ? answer.variables?.option_id : undefined
  return (
    <section className="grid gap-3 rounded-xl border border-signal/40 bg-signal/6 p-4 inset-shadow-bevel shadow-e2">
      <span className="inline-flex items-center gap-2 eyebrow text-signal-ink">
        <CircleHelpIcon className="size-4" aria-hidden="true" />
        {t("run.chat.decisions")}
      </span>
      <p lang="ru" className="text-sm text-pretty">
        {decision.question}
      </p>
      <div className="grid gap-1.5">
        {decision.options.map((option) => (
          <Button
            key={option.option_id}
            variant={option.recommended ? "default" : "outline"}
            className="h-auto min-h-11 justify-start px-3 py-2 text-left whitespace-normal"
            disabled={answer.isPending}
            aria-busy={pending === option.option_id}
            onClick={() =>
              answer.mutate({ decision_id: decision.decision_id, option_id: option.option_id })
            }
          >
            {pending === option.option_id ? (
              <Spinner />
            ) : (
              option.recommended && <SparklesIcon aria-label={t("run.chat.recommended")} />
            )}
            <span lang="ru">{option.label}</span>
          </Button>
        ))}
      </div>
      {answer.isError && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorKey(answer.error))}
        </p>
      )}
    </section>
  )
}
