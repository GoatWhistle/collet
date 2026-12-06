import enAgents from "./locales/en/agents.json"
import enChanges from "./locales/en/changes.json"
import enCommon from "./locales/en/common.json"
import enDocuments from "./locales/en/documents.json"
import enErrors from "./locales/en/errors.json"
import enForms from "./locales/en/forms.json"
import enGraph from "./locales/en/graph.json"
import enHome from "./locales/en/home.json"
import enMachines from "./locales/en/machines.json"
import enParts from "./locales/en/parts.json"
import enRisks from "./locales/en/risks.json"
import enRun from "./locales/en/run.json"
import enTools from "./locales/en/tools.json"
import enVibration from "./locales/en/vibration.json"
import enWizard from "./locales/en/wizard.json"
import ruAgents from "./locales/ru/agents.json"
import ruChanges from "./locales/ru/changes.json"
import ruCommon from "./locales/ru/common.json"
import ruDocuments from "./locales/ru/documents.json"
import ruErrors from "./locales/ru/errors.json"
import ruForms from "./locales/ru/forms.json"
import ruGraph from "./locales/ru/graph.json"
import ruHome from "./locales/ru/home.json"
import ruMachines from "./locales/ru/machines.json"
import ruParts from "./locales/ru/parts.json"
import ruRisks from "./locales/ru/risks.json"
import ruRun from "./locales/ru/run.json"
import ruTools from "./locales/ru/tools.json"
import ruVibration from "./locales/ru/vibration.json"
import ruWizard from "./locales/ru/wizard.json"

const en = {
  agents: enAgents,
  changes: enChanges,
  common: enCommon,
  documents: enDocuments,
  errors: enErrors,
  forms: enForms,
  graph: enGraph,
  home: enHome,
  machines: enMachines,
  parts: enParts,
  risks: enRisks,
  run: enRun,
  tools: enTools,
  vibration: enVibration,
  wizard: enWizard,
}

export type Dictionary = typeof en

const ru = {
  agents: ruAgents,
  changes: ruChanges,
  common: ruCommon,
  documents: ruDocuments,
  errors: ruErrors,
  forms: ruForms,
  graph: ruGraph,
  home: ruHome,
  machines: ruMachines,
  parts: ruParts,
  risks: ruRisks,
  run: ruRun,
  tools: ruTools,
  vibration: ruVibration,
  wizard: ruWizard,
} satisfies Dictionary

export type Locale = "ru" | "en"

export const LOCALES: readonly Locale[] = ["ru", "en"]

export const dictionaries: Record<Locale, Dictionary> = { ru, en }

type PluralForms = { readonly one: string; readonly other: string }

type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends PluralForms
      ? `${P}${K}`
      : Leaves<T[K], `${P}${K}.`>
}[keyof T & string]

export type MessageKey = Leaves<Dictionary>
