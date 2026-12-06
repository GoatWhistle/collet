(() => {
  const SCALE = 3.1
  const PAD_X = 14
  const PAD_Y = 16
  const ROW_AT = 0.55
  const ROW_STEP = 0.07
  const DRAW_AT = 1.45
  const CHECK_AT = 2.05

  const sec = (value) => `${value.toFixed(2)}s`
  const node = (tag, cls, text) => {
    const el = document.createElement(tag)
    if (cls) el.className = cls
    if (text !== undefined) el.textContent = text
    return el
  }

  deckScene("documents", {
    init(el) {
      const live = window.deckLive
      if (!live) return
      const np = live.np01
      const card = np.ream_card

      el.querySelector(".dc-part-id").textContent = np.task.part_id
      el.querySelector(".dc-part-name").textContent = `${np.task.name}, ${np.task.material}`
      const rows = el.querySelector(".dc-rows")
      np.route.forEach((step, i) => {
        const row = node("p", `dc-row${step.operation_id === card.operation_id ? " is-mark" : ""}`)
        row.append(node("span", "", step.number), node("span", "", step.name), node("span", "", step.machine_id), node("span", "", deckKit.fmt(step.piece_min, 1)))
        row.style.setProperty("--d", sec(ROW_AT + i * ROW_STEP))
        rows.append(row)
      })

      const backs = el.querySelector(".dc-backs")
      const others = np.route.filter((step) => step.operation_id !== card.operation_id)
      others.forEach((_, i) => {
        const back = node("div", "dc-back")
        back.style.setProperty("--i", String(others.length - i))
        back.style.setProperty("--k", String(i))
        backs.append(back)
      })
      el.querySelector(".dc-op-num").textContent = card.number
      el.querySelector(".dc-op-name").textContent = card.name
      const transition = card.transitions[0]
      el.querySelector('[data-f="machine"]').textContent = card.machine_id
      el.querySelector('[data-f="action"]').textContent = transition?.action ?? ""
      el.querySelector('[data-f="step"]').textContent = transition?.number ?? ""
      el.querySelector('[data-f="code"]').textContent = transition?.tool?.resource_id ?? ""
      el.querySelector('[data-f="tool"]').textContent = transition?.tool?.description ?? ""

      el.querySelector(".dc-code").textContent = card.sketch ?? ""
      const svg = el.querySelector(".dc-draw")
      const geo = live.geometry
      const height = geo.box.high[1]
      const px = (x) => PAD_X + x * SCALE
      const py = (y) => PAD_Y + (height - y) * SCALE
      const loopPath = (loop) => loop.map(([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("") + "Z"
      const draw = (d, cls, delay, dur = 0.7) => {
        const path = deckKit.svg("path", { d, pathLength: 1, class: `${cls} dr` }, svg)
        path.style.setProperty("--d", sec(delay))
        path.style.setProperty("--t", sec(dur))
        return path
      }
      const bottom = geo.outlines.find((o) => o.level === 0)
      const top = geo.outlines.reduce((a, b) => (b.level > a.level ? b : a))
      if (bottom) draw(loopPath(bottom.loops[0]), "dc-edge is-outer", DRAW_AT, 0.8)
      if (top) {
        draw(loopPath(top.loops[0]), "dc-edge", DRAW_AT + 0.15, 0.7)
        top.loops
          .slice(1)
          .filter((loop) => loop.length > 34)
          .forEach((loop) => draw(loopPath(loop), "dc-edge", DRAW_AT + 0.3, 0.6))
      }
      const holes = geo.cylinders.filter((c) => c.axis === "z" && c.box.low[2] === 0)
      const target = np.h04_control[0]
      const h04 = np.geometry_report.matches.find((m) => m.element_id === target?.element_id)
      const big = holes.reduce((a, b) => (b.radius > a.radius ? b : a), holes[0])
      holes.forEach((hole, i) => {
        const [cx, cy] = hole.axis_point
        const isTarget = hole === big
        const circle = deckKit.svg("circle", { cx: px(cx), cy: py(cy), r: hole.radius * SCALE, pathLength: 1, class: `dc-hole dr${isTarget ? " is-target" : ""}` }, svg)
        circle.style.setProperty("--d", sec(DRAW_AT + 0.45 + i * 0.08))
        circle.style.setProperty("--t", "0.45s")
        if (!isTarget) return
        const r = hole.radius * SCALE
        const axis = deckKit.svg("path", { d: `M${px(cx) - r - 10} ${py(cy)}H${px(cx) + r + 10}M${px(cx)} ${py(cy) - r - 10}V${py(cy) + r + 10}`, class: "dc-axis f" }, svg)
        axis.style.setProperty("--d", sec(DRAW_AT + 0.8))
        const ring = deckKit.svg("circle", { cx: px(cx), cy: py(cy), r: r + 4, class: "ping dc-ping only-motion" }, svg)
        ring.style.setProperty("--d", sec(DRAW_AT + 1.1))
        const tag = deckKit.svg("text", { x: px(cx) - r - 16, y: py(cy) + 7, class: "dc-tag f" }, svg)
        tag.textContent = h04?.element_id ?? target?.element_id ?? ""
        tag.style.setProperty("--d", sec(DRAW_AT + 0.9))
      })

      const checks = el.querySelector(".dc-checks")
      np.h04_control.forEach((row, i) => {
        const line = node("p", "dc-check")
        line.append(node("span", "dc-check-num", row.number), node("span", "dc-check-el", row.element_id), node("span", "", row.parameter.replace(/_/g, " ")), node("span", "dc-check-crit", row.criterion), node("span", "dc-check-ins", row.instrument_id))
        line.style.setProperty("--d", sec(CHECK_AT + i * 0.08))
        checks.append(line)
      })
    },
  })
})()
