"use client"

import { AnimatePresence, motion } from "motion/react"
import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { machineKind } from "@/components/three"
import { Spinner } from "@/components/ui/spinner"
import { useCatalog, usePartGeometry, useParts, useStartPartRun } from "@/lib/api"
import { useDocumentTitle, useT } from "@/lib/i18n"
import { WizardStage } from "./stage/wizard-stage"
import { StepBody } from "./step-body"
import { SummaryRail } from "./summary-rail"
import { STEPS, useWizard } from "./use-wizard"
import { WizardNav } from "./wizard-nav"
import { WizardProgress } from "./wizard-progress"

const MIN_SHOW = 2200

export function RunWizard() {
  const { t } = useT()
  useDocumentTitle("wizard.title")
  const router = useRouter()
  const params = useSearchParams()
  const preset = params.get("part")
  const parts = useParts()
  const catalog = useCatalog()
  const wizard = useWizard(
    { part: preset, step: params.get("step") },
    parts.data?.parts,
    catalog.data?.machines,
  )
  const geometry = usePartGeometry(wizard.part?.part_id ?? null)
  const start = useStartPartRun()
  const [focus, setFocus] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const building = start.isPending || start.isSuccess
  const seen = useRef(new Set<number>())
  const { step, ready, go } = wizard

  const loaded =
    (step !== 0 || parts.data !== undefined) && (step !== 2 || catalog.data !== undefined)
  useEffect(() => {
    if (loaded) seen.current.add(step)
  }, [loaded, step])

  const shown = useRef(step)
  useEffect(() => {
    if (shown.current === step) return
    shown.current = step
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" })
  }, [step])

  const submit = () => {
    if (wizard.part === null || building) return
    const began = performance.now()
    start.mutate(
      {
        partId: wizard.part.part_id,
        task: wizard.useStored ? null : wizard.taskFile,
        machineIds: wizard.selected,
        load: wizard.loadChanges,
        mode: "interactive",
      },
      {
        onSuccess: ({ run_id }) => {
          const wait = Math.max(0, MIN_SHOW - (performance.now() - began))
          window.setTimeout(() => router.push(`/runs/${encodeURIComponent(run_id)}`), wait)
        },
      },
    )
  }
  const submitRef = useRef(submit)
  submitRef.current = submit

  const next = useCallback(() => {
    if (step === STEPS.length - 1) submitRef.current()
    else if (ready[step] === true) go(step + 1)
  }, [step, ready, go])

  const stageMachines = useMemo(() => {
    const chosen = new Set(wizard.selected)
    return (catalog.data?.machines ?? []).map((machine) => ({
      id: machine.machine_id,
      kind: machineKind(machine),
      selected: chosen.has(machine.machine_id),
    }))
  }, [catalog.data, wizard.selected])

  const emptyStage = wizard.part === null && !wizard.loading

  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(26rem,32rem)]">
      <section className="relative h-[38svh] min-h-64 overflow-hidden lg:sticky lg:top-14 lg:h-[calc(100svh-3.5rem)]">
        <WizardStage
          step={step}
          partKey={wizard.part?.part_id ?? null}
          geometry={geometry.data ?? null}
          machines={stageMachines}
          focus={focus}
          building={building}
        />
        <AnimatePresence>
          {emptyStage && (
            <motion.p
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground"
            >
              {t("wizard.part.stageEmpty")}
            </motion.p>
          )}
          {geometry.isFetching && geometry.data === undefined && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-0 grid place-items-center"
            >
              <Spinner className="size-5 text-muted-foreground" />
            </motion.div>
          )}
        </AnimatePresence>
      </section>
      <section className="flex min-w-0 flex-col gap-6 px-5 pt-5 lg:gap-8 lg:border-l lg:border-line lg:bg-sunken/40 lg:px-10 lg:pt-8">
        <WizardProgress step={step} furthest={wizard.furthest} locked={building} onGo={go} />
        <SummaryRail wizard={wizard} locked={building} />
        <div className="flex-1">
          <StepBody
            wizard={wizard}
            stagger={!seen.current.has(step)}
            building={building}
            error={start.isError ? start.error : null}
            uploading={uploading}
            onUploading={setUploading}
            onFocusMachine={setFocus}
          />
        </div>
        {!building && !(uploading && step === 0) && (
          <div className="sticky bottom-0 -mx-5 border-t border-line bg-canvas/85 px-5 py-3 backdrop-blur-xl lg:-mx-10 lg:px-10 lg:py-5">
            <WizardNav
              canBack={step > 0}
              canNext={ready[step] === true}
              last={step === STEPS.length - 1}
              onBack={() => go(step - 1)}
              onNext={next}
            />
          </div>
        )}
      </section>
    </div>
  )
}
