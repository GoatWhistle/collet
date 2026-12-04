import type { Locale } from "./locale"
import enCommon from "./locales/en/common.json"
import enCompare from "./locales/en/compare.json"
import enErrors from "./locales/en/errors.json"
import enHealth from "./locales/en/health.json"
import enHome from "./locales/en/home.json"
import enModel from "./locales/en/model.json"
import enReference from "./locales/en/reference.json"
import enRun from "./locales/en/run.json"
import ruCommon from "./locales/ru/common.json"
import ruCompare from "./locales/ru/compare.json"
import ruErrors from "./locales/ru/errors.json"
import ruHealth from "./locales/ru/health.json"
import ruHome from "./locales/ru/home.json"
import ruModel from "./locales/ru/model.json"
import ruReference from "./locales/ru/reference.json"
import ruRun from "./locales/ru/run.json"

export const NAMESPACES = [
  "common",
  "errors",
  "compare",
  "health",
  "home",
  "model",
  "reference",
  "run",
] as const

export type Namespace = (typeof NAMESPACES)[number]

export const DEFAULT_NAMESPACE: Namespace = "common"

const en = {
  common: enCommon,
  errors: enErrors,
  compare: enCompare,
  health: enHealth,
  home: enHome,
  model: enModel,
  reference: enReference,
  run: enRun,
}

const ru = {
  common: ruCommon,
  errors: ruErrors,
  compare: ruCompare,
  health: ruHealth,
  home: ruHome,
  model: ruModel,
  reference: ruReference,
  run: ruRun,
}

export type Dictionary = typeof en

export const resources = { en, ru } satisfies Record<Locale, Record<Namespace, object>>
