"use client"

import { ChevronDownIcon, CircleHelpIcon, InfoIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { type RunReport, useAnswerDecision } from "@/lib/api"
import { errorKey, type MessageKey, useT } from "@/lib/i18n"

type Decision = RunReport["decisions"][number]
type Kind = "missing" | "mismatch" | "noRule"
type Doubt = { readonly decision: Decision; readonly element: string }
export type DoubtGroup = { readonly kind: Kind; readonly doubts: readonly Doubt[] }

const TOPICS = new Set(["geometry_doubt", "rule_doubt"])
const TITLES = {
  missing: "run.attention.missing",
  mismatch: "run.attention.mismatch",
  noRule: "run.attention.noRule",
} as const satisfies Record<Kind, MessageKey>

export function isElementDoubt(decision: Decision): boolean {
  return TOPICS.has(decision.topic)
}

function elementOf(decision: Decision): string {
  const directive = decision.options
    .flatMap((option) => option.directives)
    .find((item) => item.kind === "exclude_element")
  return directive?.element_id ?? decision.decision_id.split(":").at(-1) ?? ""
}

export function doubtGroups(report: RunReport, decisions: readonly Decision[]): DoubtGroup[] {
  const status = new Map(report.geometry.matches.map((match) => [match.element_id, match.status]))
  const groups = new Map<Kind, Doubt[]>()
  for (const decision of decisions.filter(isElementDoubt)) {
    const element = elementOf(decision)
    const kind: Kind =
      decision.topic === "rule_doubt"
        ? "noRule"
        : status.get(element) === "missing"
          ? "missing"
          : "mismatch"
    groups.set(kind, [...(groups.get(kind) ?? []), { decision, element }])
  }
  return [...groups].map(([kind, doubts]) => ({ kind, doubts }))
}

function optionOf(decision: Decision, excluding: boolean): string | undefined {
  const found = decision.options.find(
    (option) => option.directives.some((item) => item.kind === "exclude_element") === excluding,
  )
  return found?.option_id
}

export function DoubtRow({
  report,
  group,
}: {
  readonly report: RunReport
  readonly group: DoubtGroup
}) {
  const { t } = useT()
  const answer = useAnswerDecision(report.run_id)
  const ids = group.doubts.map((doubt) => doubt.element).join(", ")
  const open = group.doubts.filter((doubt) => doubt.decision.chosen === null)
  const busy = answer.isPending
  const exclude = (doubt: Doubt) => {
    const option = optionOf(doubt.decision, true)
    if (option !== undefined)
      answer.mutate({ decision_id: doubt.decision.decision_id, option_id: option })
  }
  const keepAll = async () => {
    for (const doubt of open) {
      const option = optionOf(doubt.decision, false)
      if (option !== undefined)
        await answer.mutateAsync({ decision_id: doubt.decision.decision_id, option_id: option })
    }
  }
  const [single] = group.doubts
  const Icon = open.length > 0 ? CircleHelpIcon : InfoIcon
  return (
    <div className="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-2.5 py-1.5">
        <Icon
          className={
            open.length > 0
              ? "mt-0.5 size-4 shrink-0 text-signal-ink"
              : "mt-0.5 size-4 shrink-0 text-warning"
          }
          aria-hidden="true"
        />
        <p className="text-pretty">
          <span className="font-medium">
            {t(TITLES[group.kind], { ids, count: group.doubts.length })}
          </span>
          {open.length === 0 && (
            <span className="text-muted-foreground">
              {" "}
              {t(group.kind === "noRule" ? "run.attention.agentKept" : "run.attention.byA02")}
            </span>
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 pl-6.5 lg:pl-0">
        {busy && <Spinner />}
        {open.length > 0 && (
          <Button size="sm" disabled={busy} onClick={() => keepAll().catch(() => undefined)}>
            {t(group.kind === "noRule" ? "run.attention.confirm" : "run.attention.keepA02")}
          </Button>
        )}
        {group.doubts.length === 1 && single !== undefined ? (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => exclude(single)}>
            {t("run.attention.exclude")} {single.element}
          </Button>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={busy}>
                {t("run.attention.exclude")}
                <ChevronDownIcon data-icon="inline-end" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {group.doubts.map((doubt) => (
                <DropdownMenuItem key={doubt.element} onSelect={() => exclude(doubt)}>
                  {doubt.element}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {answer.isError && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorKey(answer.error))}
        </p>
      )}
    </div>
  )
}
