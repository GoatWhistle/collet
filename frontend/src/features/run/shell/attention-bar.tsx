"use client"

import { TriangleAlertIcon, XIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Button } from "@/components/ui/button"
import type { RunReport } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { useReasonLines } from "../pipeline/rejections"
import { groupReasons } from "../pipeline/step-facts"
import { useDismissed } from "./attention-dismiss"
import { DecisionRow } from "./decision-row"
import { DoubtRow, doubtGroups, isElementDoubt } from "./element-doubts"
import { operationNumber } from "./operation-numbers"

type Report = RunReport

function waiting(report: Report): string[] {
  const detail =
    report.checks
      .find((check) => check.check === "prerequisites")
      ?.details.map((item) => item.text)
      .join("; ") ?? ""
  const found = [...detail.matchAll(/([A-Z][A-Z0-9]*)_needs_base_from_blocked_/g)]
  return [...new Set(found.map((match) => match[1] ?? ""))].filter((id) => id !== "")
}

function BlockedRow({ report }: { readonly report: Report }) {
  const { t } = useT()
  const lines = useReasonLines()
  const reasons = lines(report.blocked.flatMap((operation) => groupReasons(operation.reason.text)))
  const dependents = waiting(report).map((id) => operationNumber(report, id))
  return (
    <div className="flex min-h-8 items-start gap-2.5 py-1.5">
      <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
      <p className="text-pretty">
        <span className="font-medium">
          {t("run.attention.blocked", { count: report.blocked.length })}
        </span>{" "}
        <span className="text-muted-foreground">
          {reasons.join(". ")}.
          {dependents.length > 0 &&
            ` ${t("run.attention.waiting", { ids: dependents.join(", ") })}`}
        </span>
      </p>
    </div>
  )
}

export function AttentionBar({ report }: { readonly report: Report }) {
  const { t } = useT()
  const decisions = report.decisions.filter(
    (decision) =>
      decision.chosen === null || (decision.chosen_by === "default" && decision.blocking),
  )
  const signature = [
    report.run_id,
    ...decisions.map((decision) => decision.decision_id),
    ...report.blocked.map((operation) => operation.operation_id),
  ].join(" ")
  const [dismissed, dismiss] = useDismissed(signature)
  const visible = dismissed === false && (decisions.length > 0 || report.blocked.length > 0)
  const groups = doubtGroups(report, decisions)
  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          key="attention"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0, transition: { duration: 0.16 } }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="shrink-0 overflow-hidden"
        >
          <section
            aria-label={t("run.attention.title")}
            className="mx-4 mt-2 flex items-start gap-2 rounded-lg border border-line bg-surface-1 py-1.5 pr-1.5 pl-3 text-sm max-h-[30svh] overflow-y-auto overscroll-contain md:mx-6"
          >
            <div className="grid min-w-0 flex-1 gap-1.5">
              {groups.map((group) => (
                <DoubtRow key={group.kind} report={report} group={group} />
              ))}
              {decisions
                .filter((decision) => !isElementDoubt(decision))
                .map((decision) => (
                  <DecisionRow key={decision.decision_id} report={report} decision={decision} />
                ))}
              {report.blocked.length > 0 && <BlockedRow report={report} />}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              className="sticky top-0 shrink-0"
              aria-label={t("common.actions.close")}
              title={t("common.actions.close")}
              onClick={dismiss}
            >
              <XIcon />
            </Button>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
