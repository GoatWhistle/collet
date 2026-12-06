"use client"

import { useMemo } from "react"
import { useT } from "@/lib/i18n"
import type { Link } from "./layout"

type Rule = Link["rule"]

export function useRuleLabel() {
  const { t } = useT()
  return useMemo(
    () => ({
      short: (link: Link) => {
        if (link.rule.kind === "part") return t("graph.rule.partShort")
        if (link.rule.kind === "engineer") return t("graph.rule.engineerShort")
        return link.rule.rule_id
      },
      title: (rule: Rule) => t(`graph.rule.${rule.kind}`, { id: rule.rule_id }),
    }),
    [t],
  )
}
