import type { DrawingShape, Hole, MarkShapes } from "./drawing-shape"
import { linePath, regionPath, type View } from "./drawing-view"

function tone(rank: number, depth: number): string {
  const share = depth > 1 ? Math.round((rank / (depth - 1)) * 100) : 0
  return `color-mix(in oklch, var(--draw-deep) ${share}%, var(--draw-top))`
}

export function Levels({ view, shape }: { readonly view: View; readonly shape: DrawingShape }) {
  return (
    <g stroke="var(--ink-muted)" strokeWidth={0.75} strokeLinejoin="round">
      {shape.levels.map((level) => (
        <path
          key={level.rank}
          d={regionPath(view, level.region)}
          fill={tone(level.rank, shape.depth)}
          fillRule="evenodd"
        />
      ))}
      <path d={regionPath(view, shape.outline)} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
    </g>
  )
}

function CentreLines({ view, hole }: { readonly view: View; readonly hole: Hole }) {
  const x = view.x(hole.cx)
  const y = view.y(hole.cy)
  const reach = hole.r * view.scale + 6
  const dashed = reach * 2 > 36
  return (
    <path
      d={`M${x - reach} ${y}H${x + reach}M${x} ${y - reach}V${y + reach}`}
      fill="none"
      stroke="var(--ink-subtle)"
      strokeWidth={0.75}
      strokeDasharray={dashed ? "12 3 2 3" : undefined}
    />
  )
}

export function Holes({ view, holes }: { readonly view: View; readonly holes: readonly Hole[] }) {
  return (
    <g>
      {holes.map((hole) => (
        <CentreLines key={`${hole.cx}-${hole.cy}`} view={view} hole={hole} />
      ))}
    </g>
  )
}

function unique(paths: readonly string[]): string[] {
  return [...new Set(paths)].filter((path) => path !== "")
}

export interface MarksProps {
  readonly view: View
  readonly shape: DrawingShape
  readonly marks: MarkShapes
}

export function Marks({ view, shape, marks }: MarksProps) {
  return (
    <g
      stroke="var(--signal-ink)"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="color-mix(in oklch, var(--signal) 34%, transparent)"
    >
      {unique(marks.regions.map((region) => regionPath(view, region))).map((d) => (
        <path key={d} d={d} fillRule="evenodd" strokeWidth={1.75} />
      ))}
      {marks.segments.map(([x0, y0, x1, y1]) => (
        <path
          key={`${x0}-${y0}-${x1}-${y1}`}
          d={`M${view.x(x0)} ${view.y(y0)}L${view.x(x1)} ${view.y(y1)}`}
          fill="none"
          strokeWidth={3.5}
        />
      ))}
      {unique(marks.arcs.map((ring) => linePath(view, ring))).map((d) => (
        <path key={d} d={d} fill="none" strokeWidth={3.5} />
      ))}
      {marks.contour && <path d={regionPath(view, shape.outline)} fill="none" strokeWidth={3} />}
      {marks.edges &&
        shape.holes.map((hole) => (
          <circle
            key={`${hole.cx}-${hole.cy}`}
            cx={view.x(hole.cx)}
            cy={view.y(hole.cy)}
            r={hole.r * view.scale}
            fill="none"
            strokeWidth={2.5}
          />
        ))}
    </g>
  )
}
