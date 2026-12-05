import type { MessageKey } from "@/lib/i18n"
import { numberedText } from "../shell/operation-numbers"
import { checkDetail, operationList, type Translate } from "./check-detail"
import type { RunReport } from "./report"

interface Group {
  readonly key: MessageKey
  readonly reason: string
  readonly operations: readonly string[]
  readonly subjects: string[]
}

const EXCLUDE: MessageKey = "risks.repairs.exclude"
const ACTIONS: readonly { readonly pattern: RegExp; readonly key: MessageKey }[] = [
  { pattern: /^exclude_(\w+?)_for_(OP\w+?)_and_replan$/, key: EXCLUDE },
  { pattern: /^block_()(OP\w+)$/, key: "risks.repairs.block" },
  { pattern: /^restore_()(OP\w+?)_despite_engineer_skip$/, key: "risks.repairs.restore" },
  { pattern: /^switch_()(\w+?)_to_rule_\w+$/, key: "risks.repairs.switch" },
  { pattern: /^ignore_engineer_order_(OP\w+?)_before_(OP\w+)$/, key: "risks.repairs.order" },
  { pattern: /^drop_engineer_orders()()$/, key: "risks.repairs.orders" },
]

function collect(
  entries: readonly { key: MessageKey; subject: string; reason: string; operation: string }[],
) {
  const bySubject = new Map<
    string,
    { key: MessageKey; subject: string; reason: string; operations: string[] }
  >()
  for (const { key, subject, reason, operation } of entries) {
    const id = `${key}|${subject}|${reason}`
    const group = bySubject.get(id) ?? { key, subject, reason, operations: [] }
    if (!group.operations.includes(operation)) group.operations.push(operation)
    bySubject.set(id, group)
  }
  const merged = new Map<string, Group>()
  for (const { key, subject, reason, operations } of bySubject.values()) {
    const id = `${key}|${reason}|${operations.join(",")}`
    const group = merged.get(id) ?? { key, reason, operations, subjects: [] }
    if (!group.subjects.includes(subject)) group.subjects.push(subject)
    merged.set(id, group)
  }
  return [...merged.values()]
}

export function repairLines(
  report: RunReport,
  check: string,
  t: Translate,
  why: (text: string) => string,
): string[] {
  const entries = []
  const loose: string[] = []
  for (const repair of report.repairs) {
    if (repair.check !== check) continue
    const action = ACTIONS.find(({ pattern }) => pattern.test(repair.action.text))
    const match = action?.pattern.exec(repair.action.text)
    if (action === undefined || match === null || match === undefined) {
      loose.push(why(numberedText(report, repair.action.text)))
      continue
    }
    entries.push({
      key: action.key,
      subject: match[1] ?? "",
      reason: checkDetail(report, repair.problem.text, t, why),
      operation: match[2] ?? "",
    })
  }
  const lines = collect(entries).map(({ key, reason, operations, subjects }) => {
    const list = operationList(report, operations).filter((item) => item !== "")
    const target = t("risks.repairs.target", { count: list.length, operations: list.join(", ") })
    return t(key, {
      count: key === EXCLUDE ? subjects.length : list.length,
      machine: subjects.join(", "),
      before: operationList(report, subjects).join(", "),
      operations: list.join(", "),
      target,
      reason,
    })
  })
  return [...new Set([...lines, ...loose])]
}
