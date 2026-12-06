(() => {
  const LANES = ["M01", "M02", "M03", "none"]
  const LANE_H = 96
  const TILE_X = 136
  const TILE_STEP = 79
  const TILE_Y = 20
  const STAGGER = 0.045

  const sec = (value) => `${value.toFixed(2)}s`
  const node = (tag, cls, text) => {
    const el = document.createElement(tag)
    el.className = cls
    if (text !== undefined) el.textContent = text
    return el
  }

  deckScene("rebuild", {
    init(el) {
      const live = window.deckLive
      if (!live) return
      const change = live.condition_change
      const base = live.np01.route.filter((step) => step.kind === "machining")
      const order = base.map((step) => step.operation_id)
      const questions = change.no_mills.questions.filter((q) => q.topic === "base_operation_blocked")
      const bases = new Set(questions.map((q) => q.operation_id))
      const dependents = new Set(questions.flatMap((q) => q.text.match(/OP\d+/g) ?? []).filter((op) => !bases.has(op)))
      const cases = {
        no_m01: {
          from: Object.fromEntries(base.map((s) => [s.operation_id, s.machine_id])),
          to: Object.fromEntries(change.compare.steps.map((s) => [s.operation_id, s.after])),
        },
        no_mills: {
          from: Object.fromEntries(change.compare.steps.map((s) => [s.operation_id, s.after])),
          to: Object.fromEntries([
            ...change.no_mills.route.map((s) => [s.operation_id, s.machine_id]),
            ...change.no_mills.blocked.map((b) => [b.operation_id, "none"]),
          ]),
        },
      }
      for (const panel of el.querySelectorAll(".rb-panel")) {
        const spec = cases[panel.dataset.case]
        const was = panel.dataset.was.split(" ").filter(Boolean)
        const off = panel.dataset.off.split(" ").filter(Boolean)
        const start = deckKit.seconds(panel.style.getPropertyValue("--d"))
        const flip = deckKit.seconds(panel.style.getPropertyValue("--x"))
        for (const item of panel.querySelectorAll(".rb-switches li")) {
          const id = item.dataset.machine
          item.classList.toggle("is-was", was.includes(id))
          item.classList.toggle("is-off", off.includes(id))
        }
        for (const lane of panel.querySelectorAll(".rb-lane")) {
          const id = lane.dataset.lane
          lane.style.top = `${LANES.indexOf(id) * LANE_H}px`
          lane.classList.toggle("is-was", was.includes(id))
          lane.classList.toggle("is-off", off.includes(id))
          lane.append(node("i", "rb-hatch"))
        }
        const board = panel.querySelector(".rb-board")
        order.forEach((id, index) => {
          const fromRow = LANES.indexOf(spec.from[id] ?? "M01")
          const toRow = LANES.indexOf(spec.to[id] ?? spec.from[id] ?? "M01")
          const left = `${TILE_X + index * TILE_STEP}px`
          const appear = start + 0.2 + index * 0.04
          const move = flip + 0.2 + index * STAGGER
          if (toRow !== fromRow) {
            const ghost = node("span", "rb-ghost", id)
            ghost.style.left = left
            ghost.style.top = `${fromRow * LANE_H + TILE_Y}px`
            ghost.style.setProperty("--m", sec(move + 0.1))
            board.append(ghost)
          }
          const mover = node("span", "rb-mover")
          mover.style.left = left
          mover.style.top = `${toRow * LANE_H + TILE_Y}px`
          mover.style.setProperty("--from", `${(fromRow - toRow) * LANE_H}px`)
          mover.style.setProperty("--m", sec(move))
          const tile = node("span", "rb-tile", id)
          tile.style.setProperty("--d", sec(appear))
          tile.style.setProperty("--m", sec(move))
          if (LANES[toRow] === "none") tile.classList.add("is-blocked")
          else if (panel.dataset.case === "no_mills" && dependents.has(id)) tile.classList.add("is-waiting")
          if (toRow !== fromRow) tile.classList.add("is-moved")
          mover.append(tile)
          board.append(mover)
        })
      }
    },
  })
})()
