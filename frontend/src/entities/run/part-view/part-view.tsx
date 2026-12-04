import { useTranslation } from "@/shared/i18n"
import type { PartGeometry } from "../run.types"
import styles from "./part-view.module.css"

export interface PartMarker {
  readonly id: string
  readonly x: number
  readonly y: number
}

export interface PartViewProps {
  readonly geometry: PartGeometry
  readonly highlight: ReadonlySet<string>
  readonly elementFaces: ReadonlySet<string>
  readonly markers: readonly PartMarker[]
  readonly selected: string | null
}

const MARGIN = 8
const MARKER_SIZE = 4

function at(values: readonly number[], index: number): number {
  return values[index] ?? 0
}

function frame(low: number, high: number): [number, number] {
  return [low - MARGIN, high - low + 2 * MARGIN]
}

function elementHoles({ geometry, elementFaces }: PartViewProps) {
  return geometry.cylinders.filter((c) => c.axis === "z" && elementFaces.has(c.face_id))
}

function TopView(props: PartViewProps) {
  const { geometry, highlight, markers, selected } = props
  const { t } = useTranslation()
  const { low, high } = geometry.box
  const [x0, width] = frame(at(low, 0), at(high, 0))
  const [y0, height] = frame(at(low, 1), at(high, 1))
  const thickness = Math.max(at(high, 2) - at(low, 2), 1)
  const flipY = (y: number) => at(high, 1) + at(low, 1) - y
  const outlines = [...geometry.outlines].sort((a, b) => a.level - b.level)
  const holes = elementHoles(props)
  const markerY = (marker: PartMarker) => {
    const hole = holes.find(
      (c) =>
        Math.abs(at(c.axis_point, 0) - marker.x) < 1 &&
        Math.abs(at(c.axis_point, 1) - marker.y) < 1,
    )
    return flipY(marker.y) - (hole === undefined ? MARGIN / 2 : hole.radius + MARKER_SIZE / 2)
  }
  return (
    <svg
      className={styles.svg}
      viewBox={`${x0} ${y0} ${width} ${height}`}
      role="img"
      aria-label={t("run:part.top")}
    >
      {outlines.map((outline) => (
        <polygon
          key={outline.face_id}
          className={styles.face}
          data-active={highlight.has(outline.face_id)}
          fillOpacity={0.15 + (0.5 * (outline.level - at(low, 2))) / thickness}
          points={(outline.loops[0] ?? []).map((p) => `${at(p, 0)},${flipY(at(p, 1))}`).join(" ")}
        />
      ))}
      {holes.map((hole) => (
        <circle
          key={hole.face_id}
          className={styles.hole}
          data-active={highlight.has(hole.face_id)}
          cx={at(hole.axis_point, 0)}
          cy={flipY(at(hole.axis_point, 1))}
          r={hole.radius}
        />
      ))}
      {markers.map((marker) => (
        <text
          key={marker.id}
          className={styles.marker}
          fontSize={MARKER_SIZE}
          data-active={marker.id === selected}
          x={marker.x}
          y={markerY(marker)}
        >
          {marker.id}
        </text>
      ))}
    </svg>
  )
}

function FrontView(props: PartViewProps) {
  const { geometry, highlight } = props
  const { t } = useTranslation()
  const { low, high } = geometry.box
  const [x0, width] = frame(at(low, 0), at(high, 0))
  const [z0, height] = frame(at(low, 2), at(high, 2))
  const flipZ = (z: number) => at(high, 2) + at(low, 2) - z
  return (
    <svg
      className={styles.svg}
      viewBox={`${x0} ${z0} ${width} ${height}`}
      role="img"
      aria-label={t("run:part.front")}
    >
      {geometry.planes.map((plane) =>
        plane.orientation === "z" ? (
          <line
            key={plane.face_id}
            className={styles.edge}
            data-active={highlight.has(plane.face_id)}
            x1={at(plane.box.low, 0)}
            x2={at(plane.box.high, 0)}
            y1={flipZ(plane.level)}
            y2={flipZ(plane.level)}
          />
        ) : plane.orientation === "x" ? (
          <line
            key={plane.face_id}
            className={styles.edge}
            data-active={highlight.has(plane.face_id)}
            x1={plane.level}
            x2={plane.level}
            y1={flipZ(at(plane.box.low, 2))}
            y2={flipZ(at(plane.box.high, 2))}
          />
        ) : null,
      )}
      {elementHoles(props).flatMap((c) =>
        [-1, 1].map((side) => (
          <line
            key={`${c.face_id}${side}`}
            className={styles.hidden}
            data-active={highlight.has(c.face_id)}
            x1={at(c.axis_point, 0) + side * c.radius}
            x2={at(c.axis_point, 0) + side * c.radius}
            y1={flipZ(at(c.box.low, 2))}
            y2={flipZ(at(c.box.high, 2))}
          />
        )),
      )}
    </svg>
  )
}

export function PartView(props: PartViewProps) {
  const { t } = useTranslation()
  return (
    <div className={styles.views}>
      <figure className={styles.view}>
        <TopView {...props} />
        <figcaption className={styles.caption}>{t("run:part.top")}</figcaption>
      </figure>
      <figure className={styles.view}>
        <FrontView {...props} />
        <figcaption className={styles.caption}>{t("run:part.front")}</figcaption>
      </figure>
    </div>
  )
}
