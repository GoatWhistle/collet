import { clsx } from "clsx"
import { type CSSProperties, type ReactNode, useMemo } from "react"
import { useMediaQuery } from "@/shared/hooks"
import { useTranslation } from "@/shared/i18n"
import { StatusBadge, Tile } from "@/shared/ui"
import type { ElementMatch, MachineRisk, PartGeometry, RouteStep, RunReport } from "../run.types"
import styles from "./route-map.module.css"
import type { LineContent } from "./scene/line"
import { type Station, stationFaces, stationsOf } from "./stations"
import { useRouteScene } from "./use-route-scene"

export interface RouteMapProps {
  readonly report: RunReport
  readonly geometry: PartGeometry | null
  readonly selected: string | null
  readonly operation: string | null
  readonly onSelect: (key: string) => void
  readonly fallback: ReactNode
}

type FrameStyle = CSSProperties & { readonly "--stations": number }

const PHONE_QUERY = "(max-width: 48rem)"

function StationLabel({
  station,
  risk,
}: {
  readonly station: Station
  readonly risk: MachineRisk | undefined
}) {
  const { t } = useTranslation()
  if (station.kind === "blocked")
    return <StatusBadge tone="danger" icon="blocked" label={t("run:station.blocked")} />
  if (station.machine === null)
    return (
      <span className={styles.name}>
        {t(station.kind === "blank" ? "run:flow.blank" : "run:flow.part")}
      </span>
    )
  const level = risk?.level
  return (
    <>
      <span className={clsx(styles.name, styles.code)}>{station.machine}</span>
      <span className={styles.place}>{station.workplace}</span>
      {level === "medium" || level === "high" ? (
        <StatusBadge
          tone={level === "high" ? "danger" : "warning"}
          label={t("run:station.risk", { level: t(`run:risk.level.${level}`) })}
        />
      ) : null}
    </>
  )
}

function facesOf(station: Station, step: RouteStep | undefined, matches: readonly ElementMatch[]) {
  const narrowed = step === undefined ? null : stationFaces({ ...station, steps: [step] }, matches)
  return narrowed !== null && narrowed.size > 0 ? narrowed : stationFaces(station, matches)
}

export function RouteMap(props: RouteMapProps) {
  const { report, geometry, selected, operation, onSelect, fallback } = props
  const { t } = useTranslation()
  const vertical = useMediaQuery(PHONE_QUERY)
  const stations = useMemo(() => stationsOf(report), [report])
  const index = stations.findIndex((station) => station.key === selected)
  const focusStep = stations[index]?.steps.find((step) => step.number === operation)
  const focusKey = focusStep === undefined ? null : selected
  const content = useMemo<LineContent>(
    () => ({
      stations: stations.map((station) => ({
        kind: station.kind,
        faces: facesOf(
          station,
          station.key === focusKey ? focusStep : undefined,
          report.geometry.matches,
        ),
      })),
      geometry,
      blankMm: report.task.blank_mm,
      partMm: report.task.part_mm,
      vertical,
    }),
    [stations, report, geometry, vertical, focusKey, focusStep],
  )
  const scene = useRouteScene(content, index < 0 ? null : index, (picked) => {
    const station = stations[picked]
    if (station !== undefined) onSelect(station.key)
  })
  const risks = new Map(report.forecast.risks.map((risk) => [risk.machine_id, risk]))
  const frameStyle: FrameStyle = { "--stations": stations.length }
  if (scene.failed) return fallback
  return (
    <div
      ref={scene.frame}
      className={styles.frame}
      style={frameStyle}
      data-vertical={vertical}
      data-ready={scene.ready}
    >
      <div className={styles.picture} aria-hidden="true">
        <canvas ref={scene.canvas} className={styles.canvas} />
      </div>
      <ol ref={scene.labels} className={styles.labels} aria-label={t("run:flow.label")}>
        {stations.map((station) => (
          <li key={station.key} className={styles.label}>
            <Tile
              className={styles.tile}
              pressed={station.key === selected}
              onClick={() => onSelect(station.key)}
            >
              <StationLabel station={station} risk={risks.get(station.machine ?? "")} />
            </Tile>
          </li>
        ))}
      </ol>
    </div>
  )
}
