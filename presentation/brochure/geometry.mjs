export const PAPERS = {
  A4: { width: 297, height: 210 },
  A3: { width: 420, height: 297 },
}

export const FOLDS = ["gate", "z", "half"]
export const PROFILES = ["office", "press"]

export function geometry(fold, paper, inset = 0) {
  if (!FOLDS.includes(fold)) throw new Error(`unknown fold: ${fold}`)
  if (!Object.hasOwn(PAPERS, paper)) throw new Error(`unknown paper: ${paper}`)
  if (!Number.isFinite(inset) || inset < 0 || inset > 3)
    throw new Error("gateInsetMm must be between 0 and 3")
  const { width, height } = PAPERS[paper]
  const widths =
    fold === "gate"
      ? [width / 4 - inset / 2, width / 2 + inset, width / 4 - inset / 2]
      : fold === "z"
        ? [width / 3, width / 3, width / 3]
        : [width / 2, width / 2]
  let x = 0
  const panels = widths.map((panelWidth, index) => {
    const panel = { index, x, width: panelWidth }
    x += panelWidth
    return panel
  })
  const inside =
    fold === "half"
      ? ["technicalSpread", "solutionSpread"]
      : fold === "z"
        ? ["technical", "solution", "team"]
        : ["technical", "solution", "business"]
  const backs =
    fold === "half"
      ? ["coverLinks", "team"]
      : fold === "z"
        ? ["cover", "business", "example"]
        : ["cover", "team", "links"]
  return {
    fold,
    paper,
    width,
    height,
    panels,
    inside,
    backs,
    folds: panels.slice(1).map((p) => p.x),
  }
}

export function imposedPanels(model, side) {
  if (side === "inside") return model.panels.map((p) => ({ ...p, role: model.inside[p.index] }))
  if (side !== "outside") throw new Error(`unknown side: ${side}`)
  return [...model.panels]
    .reverse()
    .map((p) => ({ ...p, x: model.width - p.x - p.width, role: model.backs[p.index] }))
}

export const PIXELS_PER_MM = 96 / 25.4

export function foldAngles(fold, left, right = left) {
  const angle = (openness) => 180 * (1 - Math.min(100, Math.max(0, openness)) / 100)
  if (fold === "half") return [angle(left), 0]
  return [angle(left), 0, fold === "z" ? angle(right) : -angle(right)]
}

export function foldOffset(model, left) {
  return model.fold === "half" ? (-model.width / 4) * (1 - left / 100) : 0
}

export function printSize(paper, profile) {
  if (!PROFILES.includes(profile)) throw new Error(`unknown profile: ${profile}`)
  const sheet = PAPERS[paper]
  if (!sheet) throw new Error(`unknown paper: ${paper}`)
  const bleed = profile === "press" ? 3 : 0
  return { width: sheet.width + bleed * 2, height: sheet.height + bleed * 2, bleed }
}
