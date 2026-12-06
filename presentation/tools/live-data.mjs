import fs from "node:fs"
import path from "node:path"
import { execSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const DECK = path.resolve(HERE, "..")
const REPO = path.resolve(DECK, "..")
const API = (process.env.DECK_API ?? "http://127.0.0.1:8001/api/v1").replace(/\/$/, "")
const LIVE = path.join(DECK, "src", "data", "live.json")
const NUMBERS = path.join(DECK, "src", "data", "numbers.json")
const SOURCE = "presentation/src/data/live.json"
const PARTS = ["np-01", "np-02", "np-03", "np-04"]
const NPK = path.join(REPO, "data", "defense", "np-k")

const fail = (message) => {
  console.error(`live data: ${message}`)
  process.exit(1)
}

const call = async (method, url, body) => {
  const init = { method }
  if (body instanceof FormData) init.body = body
  else if (body !== undefined) {
    init.body = JSON.stringify(body)
    init.headers = { "content-type": "application/json" }
  }
  let response
  try {
    response = await fetch(`${API}${url}`, init)
  } catch {
    fail(`API ${API} is not reachable; start the stand (docker compose up) or set DECK_API`)
  }
  const text = await response.text()
  if (!response.ok) fail(`${method} ${url} answered ${response.status}: ${text.slice(0, 300)}`)
  return text ? JSON.parse(text) : null
}

const get = (url) => call("GET", url)
const post = (url, body) => call("POST", url, body)
const report = async (created) => get(`/runs/${created.run_id}`)

const attach = (form, field, dir, test) => {
  const name = fs.readdirSync(dir).find(test)
  if (!name) fail(`no file for ${field} in ${path.relative(REPO, dir)}`)
  form.append(field, new Blob([fs.readFileSync(path.join(dir, name))]), name)
}

const summary = (run) => ({
  run_id: run.run_id,
  part: run.task.part_id,
  status: run.status,
  operations: run.steps.length,
  blocked: run.blocked.length,
  questions: run.questions.length,
  matched: run.geometry.matches.filter((m) => m.status === "matched").length,
  elements: run.geometry.matches.length,
  checks_passed: run.checks.filter((c) => c.status === "passed").length,
  checks: run.checks.length,
  repairs: run.repairs.length,
  agents_ms: run.agents.reduce((sum, a) => sum + a.duration_ms, 0),
})

const route = (run) =>
  run.steps.map((s) => ({
    number: s.number,
    operation_id: s.operation_id,
    name: s.name,
    kind: s.kind,
    machine_id: s.machine_id,
    workplace: s.workplace,
    elements: s.element_ids,
    setup_min: s.setup_min,
    piece_min: s.piece_min,
    candidates: s.candidates,
    reason: s.reason,
  }))

const downsample = (rows, keep) => {
  if (rows.length <= keep) return rows
  const step = rows.length / keep
  return Array.from({ length: keep }, (_, i) => rows[Math.floor(i * step)])
}

const main = async () => {
  await get("/health")
  const model = await get("/forecast/model")
  const catalog = await get("/reference/catalog")

  const parts = []
  let base = null
  for (const part of PARTS) {
    const run = await report(await post(`/runs/demo/${part}`, { availability: {} }))
    parts.push(summary(run))
    if (part === "np-01") base = run
  }
  const geometry = await get(`/runs/${base.run_id}/geometry`)

  const noM01 = await report(await post(`/runs/${base.run_id}/rerun`, { availability: { M01: false } }))
  const compare = await get(`/runs/${base.run_id}/compare/${noM01.run_id}`)
  const noMills = await report(await post(`/runs/${base.run_id}/rerun`, { availability: { M01: false, M02: false } }))

  const initial = path.join(NPK, "initial")
  const npkForm = new FormData()
  attach(npkForm, "step", initial, (n) => n.toLowerCase().endsWith(".step"))
  attach(npkForm, "requirements", initial, (n) => n.endsWith("_Требования.csv"))
  attach(npkForm, "task", initial, (n) => n.endsWith("_Задание.docx"))
  attach(npkForm, "readings", path.join(initial, "04_Данные_ML"), (n) => n.includes("A10_01"))
  npkForm.append("mode", "interactive")
  const npk = await report(await post("/runs", npkForm))

  const changeForm = new FormData()
  attach(changeForm, "step", initial, (n) => n.toLowerCase().endsWith(".step"))
  attach(changeForm, "requirements", initial, (n) => n.endsWith("_Требования.csv"))
  attach(changeForm, "task", initial, (n) => n.endsWith("_Задание.docx"))
  attach(changeForm, "readings", path.join(initial, "04_Данные_ML"), (n) => n.includes("A10_01"))
  attach(changeForm, "availability", path.join(NPK, "condition-change"), (n) => n.includes("A10_03") && n.endsWith(".csv"))
  changeForm.append("mode", "interactive")
  const npkChange = await report(await post("/runs", changeForm))

  const readings = {}
  for (const machine of ["M01", "M02", "M03"]) {
    const data = await get(`/forecast/readings?machine=${machine}`)
    readings[machine] = { ...data, readings: downsample(data.readings ?? [], 160) }
  }

  const ream = base.cards.find((c) => c.operation_id === "OP60") ?? null
  const h04 = (base.control?.controls ?? []).filter((r) => JSON.stringify(r).includes("H04"))
  const tests = execSync("git grep -c \"def test_\" -- backend/tests/api", { cwd: REPO, encoding: "utf8" })
    .trim()
    .split("\n")
    .reduce((sum, line) => sum + Number(line.split(":").pop()), 0)
  const commit = execSync("git rev-parse --short HEAD", { cwd: REPO, encoding: "utf8" }).trim()

  const live = {
    meta: { captured_at: new Date().toISOString(), api: API, commit, method: "tools/live-data.mjs runs every case part, the NP-01 condition changes and the defense part NP-K through the stand API and stores the reports" },
    model: { version: model.version, trained_at: model.trained_at, metrics: model.metrics, weights: model.weights },
    catalog: {
      machines: catalog.machines ?? [],
      counts: Object.fromEntries(Object.entries(catalog).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])),
    },
    parts,
    np01: {
      run_id: base.run_id,
      task: base.task,
      agents: base.agents,
      route: route(base),
      checks: base.checks,
      decisions: base.decisions,
      trace: base.trace,
      requirements: base.requirements,
      geometry_report: base.geometry,
      forecast: base.forecast,
      ream_card: ream,
      control: base.control,
      h04_control: h04,
      norms: base.norms.map((n) => ({ norm_id: n.norm_id, applies_to: n.applies_to })),
    },
    geometry,
    condition_change: {
      no_m01: { run_id: noM01.run_id, route: route(noM01), blocked: noM01.blocked, summary: summary(noM01) },
      compare,
      no_mills: { run_id: noMills.run_id, route: route(noMills), blocked: noMills.blocked, questions: noMills.questions, summary: summary(noMills) },
    },
    npk: {
      initial: { run_id: npk.run_id, status: npk.status, task: npk.task, forecast: npk.forecast, route: route(npk), decisions: npk.decisions, blocked: npk.blocked, summary: summary(npk) },
      change: { run_id: npkChange.run_id, status: npkChange.status, availability: npkChange.availability, forecast: npkChange.forecast, route: route(npkChange), decisions: npkChange.decisions, blocked: npkChange.blocked, questions: npkChange.questions, summary: summary(npkChange) },
    },
    readings,
    tests: { api_tests: tests },
  }
  fs.mkdirSync(path.dirname(LIVE), { recursive: true })
  fs.writeFileSync(LIVE, JSON.stringify(live, null, 2) + "\n")
  fs.writeFileSync(path.join(DECK, "src", "core", "js", "live-data.js"), `window.deckLive = ${JSON.stringify(live)}\n`)

  const m = model.metrics
  const ops = (run) => run.steps.length
  const totalMs = parts.map((p) => p.agents_ms)
  const moved = (compare.steps ?? []).filter((s) => s.change === "reassigned").length
  const npkM02 = npkChange.forecast.risks.find((r) => r.machine_id === "M02")?.probability ?? npk.forecast.risks.find((r) => r.machine_id === "M02")?.probability
  const at = (key, value, note, extra = {}) => [key, { value, source: SOURCE, note, ...extra }]
  const entries = [
    at("live_pr_auc", m.metric_value, `PR-AUC on the later test period, ${m.test_size} windows, ${m.test_positive} with failure`, { digits: 3 }),
    at("live_baseline_pr_auc", m.baseline_value, "PR-AUC of the vibration threshold on the same test period", { digits: 3 }),
    at("live_precision", m.precision_at_threshold * 100, "Precision at threshold 0.5 on the test period", { digits: 0, unit: " %" }),
    at("live_recall", m.recall_at_threshold * 100, "Recall at threshold 0.5 on the test period", { digits: 0, unit: " %" }),
    at("live_train_windows", m.train_size, "Training windows before the test period"),
    at("live_train_failures", m.train_positive, "Training windows with a failure in the next 24 h"),
    at("live_test_windows", m.test_size, "Test windows"),
    at("live_test_failures", m.test_positive, "Test windows with a failure in the next 24 h"),
    at("live_features", model.weights.length, "Sensor features of the logistic regression"),
    at("live_parts", parts.length, "Case parts run through the stand"),
    at("live_ops_np01", ops(base), "Operations in the NP-01 route with all machines available"),
    at("live_elements_matched", parts.reduce((s, p) => s + p.matched, 0), "A02 elements matched to STEP faces across the case parts"),
    at("live_elements_total", parts.reduce((s, p) => s + p.elements, 0), "A02 elements across the case parts"),
    at("live_blocked_all", parts.reduce((s, p) => s + p.blocked, 0), "Operations without a machine across the case parts, all machines available"),
    at("live_checks", base.checks.length, "Verifier checks per run"),
    at("live_checks_passed", parts.reduce((s, p) => s + p.checks_passed, 0), "Verifier checks passed on the first draft across the case parts"),
    at("live_checks_total", parts.reduce((s, p) => s + p.checks, 0), "Verifier checks run across the case parts"),
    at("live_agents_ms_min", Math.min(...totalMs), "Fastest agent pipeline across the case parts, without document rendering", { unit: " мс" }),
    at("live_agents_ms_max", Math.max(...totalMs), "Slowest agent pipeline across the case parts, without document rendering", { unit: " мс" }),
    at("live_moved_no_m01", moved, "NP-01 operations that changed machine when M01 is unavailable"),
    at("live_blocked_no_mills", noMills.blocked.length, "NP-01 operations without a machine when M01 and M02 are unavailable"),
    at("live_npk_ops", ops(npk), "Operations in the NP-K route before the condition change"),
    at("live_npk_status", npkChange.status === "awaiting_decision" ? "ждёт решения" : "готов", "NP-K run status after the condition change in ask mode"),
    at("live_npk_m02_risk", npkM02 ?? 0, "Failure risk of M02 in 24 h for NP-K with the A10_01 readings", { digits: 2 }),
    at("live_machines", (catalog.machines ?? []).length, "Workplaces in A05_01"),
    at("live_api_tests", tests, "API tests in backend/tests/api"),
  ]
  const numbers = fs.existsSync(NUMBERS) ? JSON.parse(fs.readFileSync(NUMBERS, "utf8")) : {}
  for (const [key, value] of entries) numbers[key] = value
  fs.writeFileSync(NUMBERS, JSON.stringify(numbers, null, 2) + "\n")
  console.log(`live.json from ${API} at ${commit}: ${parts.length} parts, NP-01 ${ops(base)} ops, no M01 moved ${moved}, NP-K ${npk.status}/${npkChange.status}; ${entries.length} numbers`)
}

main()
