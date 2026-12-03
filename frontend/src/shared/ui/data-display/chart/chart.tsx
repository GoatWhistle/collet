import { clsx } from "clsx"
import { useId } from "react"
import { useElementWidth } from "../../../hooks"
import { useFormatters } from "../../../i18n"
import styles from "./chart.module.css"
import { labelStride, linearScale, project, type Scale } from "./chart-scale"
import { type ChartSpec, seriesValues } from "./chart-spec"

export interface ChartProps {
  readonly spec: ChartSpec
  readonly className?: string | undefined
}

const DEFAULT_WIDTH = 640
const MIN_WIDTH = 240
const LABEL_PITCH = 64
const HEIGHT = 260
const LEFT = 56
const RIGHT = 12
const TOP = 12
const BOTTOM = 32
const BAR_GAP = 0.2

interface Frame {
  readonly width: number
  readonly scale: Scale
  readonly band: number
  x(index: number): number
  y(value: number): number
}

function frameOf(spec: ChartSpec, width: number): Frame {
  const values = spec.y.flatMap((key) => seriesValues(spec, key))
  const scale = linearScale(values, 4, spec.type === "bar")
  const count = spec.data.length
  const band = (width - LEFT - RIGHT) / Math.max(1, count)
  return {
    width,
    scale,
    band,
    x: (index) => LEFT + band * (index + 0.5),
    y: (value) => project(value, scale, HEIGHT - BOTTOM, TOP),
  }
}

function useNumber(): (value: number) => string {
  const format = useFormatters()
  return (value) => format.number(value, Number.isInteger(value) ? 0 : 2)
}

function Axes({ spec, frame }: { readonly spec: ChartSpec; readonly frame: Frame }) {
  const number = useNumber()
  const stride = labelStride(spec.data.length, Math.floor((frame.width - LEFT) / LABEL_PITCH))
  return (
    <g className={styles.axes}>
      {frame.scale.ticks.map((tick) => (
        <g key={tick}>
          <line
            className={styles.grid}
            x1={LEFT}
            x2={frame.width - RIGHT}
            y1={frame.y(tick)}
            y2={frame.y(tick)}
          />
          <text
            className={styles.tick}
            x={LEFT - 8}
            y={frame.y(tick)}
            textAnchor="end"
            dominantBaseline="middle"
          >
            {number(tick)}
          </text>
        </g>
      ))}
      {spec.data.map((row, index) =>
        index % stride === 0 ? (
          <text
            key={String(row[spec.x])}
            className={styles.tick}
            x={frame.x(index)}
            y={HEIGHT - BOTTOM + 20}
            textAnchor="middle"
          >
            {String(row[spec.x])}
          </text>
        ) : null,
      )}
    </g>
  )
}

function Bars({ spec, frame }: { readonly spec: ChartSpec; readonly frame: Frame }) {
  const width = (frame.band * (1 - BAR_GAP)) / spec.y.length
  const base = frame.y(Math.max(frame.scale.min, 0))
  return (
    <g>
      {spec.y.map((key, series) =>
        seriesValues(spec, key).map((value, index) => {
          const top = frame.y(value)
          const left = frame.x(index) - (width * spec.y.length) / 2 + width * series
          return (
            <rect
              key={`${key}-${String(spec.data[index]?.[spec.x])}`}
              className={styles.bar}
              data-series={series + 1}
              x={left}
              y={Math.min(top, base)}
              width={Math.max(1, width - 2)}
              height={Math.max(1, Math.abs(base - top))}
            />
          )
        }),
      )}
    </g>
  )
}

function Lines({ spec, frame }: { readonly spec: ChartSpec; readonly frame: Frame }) {
  return (
    <g>
      {spec.y.map((key, series) => {
        const points = seriesValues(spec, key).map(
          (value, index) => `${frame.x(index)},${frame.y(value)}`,
        )
        return (
          <polyline
            key={key}
            className={styles.line}
            data-series={series + 1}
            points={points.join(" ")}
          />
        )
      })}
    </g>
  )
}

function DataTable({ spec }: { readonly spec: ChartSpec }) {
  const number = useNumber()
  return (
    <table className="visually-hidden">
      <thead>
        <tr>
          <th scope="col">{spec.x}</th>
          {spec.y.map((key) => (
            <th key={key} scope="col">
              {spec.unit === "" ? key : `${key}, ${spec.unit}`}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {spec.data.map((row) => (
          <tr key={String(row[spec.x])}>
            <th scope="row">{String(row[spec.x])}</th>
            {spec.y.map((key) => (
              <td key={key}>{number(Number(row[key]))}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Chart({ spec, className }: ChartProps) {
  const titleId = useId()
  const [plotRef, measured] = useElementWidth<HTMLDivElement>(DEFAULT_WIDTH)
  const frame = frameOf(spec, Math.max(MIN_WIDTH, measured))
  return (
    <figure className={clsx(styles.chart, className)} aria-labelledby={titleId}>
      <figcaption id={titleId} className={styles.caption}>
        <span>{spec.title}</span>
        {spec.unit === "" ? null : <span className={styles.unit}>{spec.unit}</span>}
      </figcaption>
      {spec.y.length > 1 ? (
        <ul className={styles.legend}>
          {spec.y.map((key, series) => (
            <li key={key} className={styles.entry} data-series={series + 1}>
              <span className={styles.swatch} />
              {key}
            </li>
          ))}
        </ul>
      ) : null}
      <div ref={plotRef} className={styles.plotBox}>
        <svg className={styles.plot} viewBox={`0 0 ${frame.width} ${HEIGHT}`} aria-hidden="true">
          <Axes spec={spec} frame={frame} />
          {spec.type === "bar" ? (
            <Bars spec={spec} frame={frame} />
          ) : (
            <Lines spec={spec} frame={frame} />
          )}
        </svg>
      </div>
      <DataTable spec={spec} />
    </figure>
  )
}
