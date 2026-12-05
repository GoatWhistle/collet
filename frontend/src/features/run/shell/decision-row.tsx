"use client"

import { CircleHelpIcon, InfoIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { type RunReport, useAnswerDecision } from "@/lib/api"
import { errorKey, formatPercent, type MessageKey, useReasonText, useT } from "@/lib/i18n"
import { numberedText, operationsIn } from "./operation-numbers"

type Decision = RunReport["decisions"][number]
type Option = Decision["options"][number]

const OPTION_KEYS: Record<string, MessageKey> = {
  accept_risk: "run.attention.option.accept",
  forbid_machine: "run.attention.option.forbid",
  pin_machine: "run.attention.option.pin",
  exclude_element: "run.attention.option.exclude",
}

function useOptionLabel(): (option: Option) => string {
  const { t } = useT()
  const why = useReasonText()
  return (option) => {
    const [first] = option.directives
    if (first === undefined) return t("run.attention.option.keep")
    const key = OPTION_KEYS[first.kind]
    if (key === undefined) return why(option.label)
    return t(key, { machine: first.machine_id ?? "", element: first.element_id ?? "" })
  }
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function useQuestion(report: RunReport): (decision: Decision) => string {
  const { t, locale } = useT()
  const why = useReasonText()
  return (decision) => {
    const machine = decision.options.flatMap((option) => option.directives)[0]?.machine_id
    const risk = report.forecast.risks.find((item) => item.machine_id === machine)
    if (decision.topic !== "high_risk_no_alternative" || machine == null || risk === undefined)
      return why(numberedText(report, decision.question))
    return t("run.attention.riskOnly", {
      operations: operationsIn(report, decision.question).join(", "),
      machine,
      value: formatPercent(locale, risk.probability),
      hours: String(risk.horizon_h),
    })
  }
}

export function DecisionRow({
  report,
  decision,
}: {
  readonly report: RunReport
  readonly decision: Decision
}) {
  const { t } = useT()
  const why = useReasonText()
  const labelOf = useOptionLabel()
  const question = useQuestion(report)
  const answer = useAnswerDecision(report.run_id)
  const chosen = decision.options.find((option) => option.option_id === decision.chosen)
  const pending = answer.isPending ? answer.variables?.option_id : undefined
  const options =
    chosen === undefined ? decision.options : decision.options.filter((option) => option !== chosen)
  const Icon = chosen === undefined ? CircleHelpIcon : InfoIcon
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
      <div className="flex min-w-0 flex-1 gap-3">
        <Icon
          className={
            chosen === undefined
              ? "mt-0.5 size-5 shrink-0 text-signal-ink"
              : "mt-0.5 size-5 shrink-0 text-muted-foreground"
          }
          aria-hidden="true"
        />
        <p className="text-pretty">
          <span className="font-medium">
            {chosen === undefined
              ? t("run.attention.decide")
              : t("run.attention.defaulted", { choice: labelOf(chosen) })}
          </span>
          {chosen === undefined && (
            <span className="text-muted-foreground"> {question(decision)}</span>
          )}
        </p>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2 pl-8 lg:pl-0">
        {options.map((option) => (
          <Button
            key={option.option_id}
            variant={chosen === undefined && option.recommended ? "default" : "outline"}
            className="h-auto min-h-9 max-w-full shrink py-2 text-left whitespace-normal"
            title={why(numberedText(report, option.label))}
            disabled={answer.isPending}
            aria-busy={pending === option.option_id}
            onClick={() =>
              answer.mutate({ decision_id: decision.decision_id, option_id: option.option_id })
            }
          >
            {pending === option.option_id && <Spinner />}
            {chosen === undefined
              ? capitalize(labelOf(option))
              : t("run.attention.change", { choice: labelOf(option) })}
          </Button>
        ))}
      </div>
      {answer.isError && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorKey(answer.error))}
        </p>
      )}
    </div>
  )
}
