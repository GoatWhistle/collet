import type { VoiceProblem } from "@/shared/audio"
import type { VoiceRecorder, VoiceState } from "@/shared/hooks"
import { useTranslation } from "@/shared/i18n"
import { Icon, IconButton, VoiceWave } from "@/shared/ui"
import styles from "./voice-controls.module.css"

export interface VoiceControlsProps {
  readonly recorder: VoiceRecorder
  readonly available: boolean
}

const STATE_KEY = {
  idle: "chat:voice.listening",
  starting: "chat:voice.starting",
  listening: "chat:voice.listening",
  transcribing: "chat:voice.transcribing",
} as const satisfies Record<VoiceState, string>

const PROBLEM_KEY = {
  denied: "chat:voice.problem.denied",
  microphone: "chat:voice.problem.microphone",
  busy: "chat:voice.problem.busy",
  lost: "chat:voice.problem.lost",
  silence: "chat:voice.problem.silence",
  unavailable: "chat:voice.problem.unavailable",
  failed: "chat:voice.problem.failed",
} as const satisfies Record<VoiceProblem, string>

function Clock({ elapsedMs }: { readonly elapsedMs: number }) {
  const { t } = useTranslation()
  const total = Math.floor(elapsedMs / 1000)
  const seconds = String(total % 60).padStart(2, "0")
  return (
    <span className={styles.clock} role="timer">
      {t("chat:voice.elapsed", { minutes: Math.floor(total / 60), seconds })}
    </span>
  )
}

export function VoiceControls({ recorder, available }: VoiceControlsProps) {
  const { t } = useTranslation()
  if (recorder.state === "idle")
    return available ? (
      <IconButton icon="microphone" label={t("chat:voice.start")} onClick={recorder.start} />
    ) : null
  const listening = recorder.state === "listening"
  return (
    <div className={styles.strip}>
      <span className={styles.dot} data-live={listening} aria-hidden="true" />
      <span className="visually-hidden" role="status">
        {t(STATE_KEY[recorder.state])}
      </span>
      <VoiceWave level={recorder.level} active={listening} />
      <Clock elapsedMs={recorder.elapsedMs} />
      <IconButton icon="trash" label={t("chat:voice.cancel")} onClick={recorder.cancel} />
      <IconButton
        icon="check"
        tone="primary"
        label={t("chat:voice.finish")}
        disabled={recorder.state === "starting"}
        pending={recorder.state === "transcribing"}
        onClick={recorder.finish}
      />
    </div>
  )
}

export function VoiceProblemLine({ problem }: { readonly problem: VoiceProblem | null }) {
  const { t } = useTranslation()
  if (problem === null) return null
  return (
    <p className={styles.problem} role="alert">
      <Icon name="alert" size="sm" />
      <span>{t(PROBLEM_KEY[problem])}</span>
    </p>
  )
}
