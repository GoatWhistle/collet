import { useState } from "react"
import { type ElementMatch, PartView, type RunReport, useRunGeometry } from "@/entities/run"
import { useErrorText, useFormatters, useTranslation } from "@/shared/i18n"
import {
  Card,
  DataTable,
  ErrorState,
  NoValue,
  Skeleton,
  StatusBadge,
  type StatusTone,
} from "@/shared/ui"
import styles from "./run-page.module.css"

export interface PartSectionProps {
  readonly report: RunReport
}

const TONE: Readonly<Record<string, StatusTone>> = {
  matched: "success",
  mismatch: "warning",
  missing: "danger",
}

function markersOf(report: RunReport) {
  const seen = new Map<string, { id: string; x: number; y: number }>()
  for (const r of report.requirements)
    if (!seen.has(r.element_id) && r.x_mm !== null && r.y_mm !== null)
      seen.set(r.element_id, { id: r.element_id, x: r.x_mm, y: r.y_mm })
  return [...seen.values()]
}

export function PartSection({ report }: PartSectionProps) {
  const { t } = useTranslation()
  const format = useFormatters()
  const errorText = useErrorText()
  const geometry = useRunGeometry(report.run_id)
  const [selected, setSelected] = useState<string | null>(null)
  const match = report.geometry.matches.find((m) => m.element_id === selected)
  const statusLabel = (status: string) =>
    status in TONE ? t(`run:part.status.${status as "matched"}`) : status
  const size = report.geometry.size_mm.map((v) => format.number(v, 0))
  return (
    <div className={styles.split}>
      <Card
        title={t("run:part.title")}
        description={t("run:part.size", { x: size[0], y: size[1], z: size[2] })}
        eyebrow={report.geometry.source_file}
      >
        {geometry.isError ? (
          <ErrorState title={errorText(geometry.error)} onRetry={() => void geometry.refetch()} />
        ) : geometry.data === undefined ? (
          <Skeleton shape="block" />
        ) : (
          <PartView
            geometry={geometry.data}
            highlight={new Set(match?.face_ids ?? [])}
            elementFaces={new Set(report.geometry.matches.flatMap((m) => m.face_ids))}
            markers={markersOf(report)}
            selected={selected}
          />
        )}
      </Card>
      <Card title={t("run:part.elements")} description={t("run:part.elementsHint")}>
        <DataTable<ElementMatch>
          caption={t("run:part.elements")}
          rows={report.geometry.matches}
          rowKey={(m) => m.element_id}
          selectedKey={selected}
          onRowClick={(m) => setSelected(m.element_id === selected ? null : m.element_id)}
          rowLabel={(m) => t("run:part.show", { element: m.element_id })}
          columns={[
            { key: "id", header: t("run:part.element"), render: (m) => m.element_id, mono: true },
            { key: "type", header: t("run:part.type"), render: (m) => m.feature_type },
            {
              key: "status",
              header: t("run:part.state"),
              render: (m) => (
                <StatusBadge tone={TONE[m.status] ?? "neutral"} label={statusLabel(m.status)} />
              ),
            },
            {
              key: "faces",
              header: t("run:part.faces"),
              render: (m) => (m.face_ids.length > 0 ? m.face_ids.join(" ") : <NoValue />),
              mono: true,
            },
          ]}
        />
        {match === undefined ? null : <p className={styles.evidence}>{match.evidence}</p>}
        {report.geometry.extras.length > 0 ? (
          <ul className={styles.list}>
            {report.geometry.extras.map((extra) => (
              <li key={extra.face_id} className={styles.evidence}>
                {t("run:part.extra", { face: extra.face_id, detail: extra.detail })}
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
    </div>
  )
}
