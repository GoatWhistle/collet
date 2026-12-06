(() => {
  const X0 = 560
  const DX = 148
  const Y0 = 400
  const DY = 110
  const CW = 108
  const CH = 72
  const ROWS = ["M01", "M02", "M03", "Q01"]
  const DEMO = {
    M01: [0.04, 0.05, 0.03, 0.06, 0.04, 0.05, 0.07, 0.03, 0.09],
    M02: [0.09, 0.11, 0.08, 0.12, 0.1, 0.09, 0.13, 0.08, 0.14],
    M03: [0.31, 0.27, 0.25, 0.29, 0.21, 0.18, 0.24, 0.16, 0.2],
    Q01: [0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.02],
  }
  const T_CELLS = 0.35
  const T_DP = 2.05
  const DP_STEP = 0.075
  const T_PATH = 2.8

  const sec = (value) => `${value.toFixed(2)}s`
  const elbow = (x1, y1, x2, y2) => {
    if (y1 === y2) return `M${x1} ${y1}H${x2}`
    const xm = (x1 + x2) / 2
    return `M${x1} ${y1}H${xm}V${y2}H${x2}`
  }

  deckScene("machine", {
    init(el) {
      const live = window.deckLive
      const tech = window.deckTech
      if (!live || !tech) return
      const ops = live.np01.route.filter((step) => step.kind !== "transport")
      const catalog = Object.fromEntries(live.catalog.machines.map((m) => [m.machine_id, m]))
      const lists = Object.fromEntries(tech.tooling.machines.map((m) => [m.machine_id, m.operation_ids]))
      const transitions = tech.tooling.transitions
      const penalty = Number(el.querySelector('[data-num="w4_switch_penalty"]')?.dataset.value ?? 0)
      const x = (i) => X0 + i * DX
      const y = (row) => Y0 + row * DY

      const verdict = (op, machine) => {
        const listed = lists[machine]?.includes(op.operation_id)
        const declared = op.candidates.find((c) => c.machine_id === machine)
        if (!catalog[machine]?.available || !listed || (declared && !declared.eligible)) return "type"
        const own = transitions.filter((t) => t.operation_id === op.operation_id)
        if (own.some((t) => t.tool && !t.tool.machine_ids.includes(machine))) return "tool"
        if (own.some((t) => t.machines.find((m) => m.machine_id === machine)?.status !== "ok")) return "mode"
        return null
      }

      const grid = ops.map((op) => ROWS.map((machine) => verdict(op, machine)))
      const cost = []
      const from = []
      ops.forEach((op, i) => {
        cost[i] = []
        from[i] = []
        ROWS.forEach((machine, r) => {
          if (grid[i][r]) return
          const own = DEMO[machine]?.[i] ?? 0.1
          if (!i) {
            cost[i][r] = own
            return
          }
          let best = Infinity
          let arg = -1
          ROWS.forEach((_, p) => {
            if (cost[i - 1][p] === undefined) return
            const value = cost[i - 1][p] + own + (p === r ? 0 : penalty)
            if (value < best - 1e-9) {
              best = value
              arg = p
            }
          })
          if (arg >= 0) {
            cost[i][r] = best
            from[i][r] = arg
          }
        })
      })

      const rows = el.querySelector(".mc-rows")
      ROWS.forEach((_, r) => {
        const lane = deckKit.svg("line", { x1: x(0) - 70, x2: x(ops.length - 1) + 56, y1: y(r), y2: y(r), class: "mc-lane f" }, rows)
        lane.style.setProperty("--d", sec(0.2 + r * 0.05))
      })
      const ghosts = el.querySelector(".mc-ghosts")
      const stage = deckKit.svg("text", { x: 120, y: Y0 - 78, class: "mc-op is-label f" }, rows)
      stage.textContent = el.querySelector("template")?.content.querySelector(".mc-stage-word")?.textContent ?? ""
      stage.style.setProperty("--d", "0.4s")
      ops.forEach((op, i) => {
        const left = 120 + i * 188
        const head = deckKit.svg("text", { x: x(i), y: Y0 - 78, class: "mc-op mc-fly" }, rows)
        head.textContent = String(i + 1)
        head.style.setProperty("--d", sec(0.05 + i * 0.035))
        head.style.setProperty("--dx", `${(left + 154 - x(i)).toFixed(1)}px`)
        head.style.setProperty("--dy", `${(782 - (Y0 - 78)).toFixed(1)}px`)
        const ghost = document.createElement("span")
        ghost.className = "mc-ghost"
        ghost.style.left = `${left}px`
        ghost.style.setProperty("--d", sec(0.05 + i * 0.035))
        ghosts.append(ghost)
      })

      const cells = el.querySelector(".mc-cells")
      const edges = el.querySelector(".mc-edges")
      const chosen = ops.map((op) => ROWS.indexOf(op.machine_id))
      ops.forEach((op, i) => {
        ROWS.forEach((machine, r) => {
          const reason = grid[i][r]
          const g = deckKit.svg("g", { class: `mc-cell${reason ? " is-out" : ""}${chosen[i] === r ? " is-chosen" : ""}`, transform: `translate(${x(i)} ${y(r)})` }, cells)
          const body = deckKit.svg("g", { class: "mc-cell-body" }, g)
          body.style.setProperty("--d", sec(T_CELLS + i * 0.035 + r * 0.02))
          deckKit.svg("rect", { x: -CW / 2, y: -CH / 2, width: CW, height: CH, class: "mc-box" }, body)
          if (reason) {
            const at = 0.9 + i * 0.04 + r * 0.03
            body.style.setProperty("--out", sec(at))
            const cross = deckKit.svg("path", { d: "M-12 -12L12 12M12 -12L-12 12", class: "mc-x" }, body)
            cross.style.setProperty("--out", sec(at))
            return
          }
          const at = T_DP + i * DP_STEP
          const label = deckKit.svg("text", { x: 0, y: 9, class: "mc-cost" }, body)
          label.textContent = deckKit.fmt(DEMO[machine]?.[i] ?? 0, 2)
          label.style.setProperty("--dp", sec(at))
          body.style.setProperty("--dp", sec(at))
          body.style.setProperty("--pick", sec(T_PATH + (i / Math.max(1, ops.length - 1)) * 0.55))
          if (i && from[i][r] !== undefined) {
            const p = from[i][r]
            const edge = deckKit.svg(
              "path",
              { d: elbow(x(i - 1) + CW / 2, y(p), x(i) - CW / 2, y(r)), pathLength: 1, class: "mc-edge dr" },
              edges,
            )
            edge.style.setProperty("--d", sec(at - 0.05))
            edge.style.setProperty("--t", "0.3s")
          }
        })
      })

      const d = chosen.map((r, i) => (i ? elbow(x(i - 1), y(chosen[i - 1]), x(i), y(r)).replace(/^M[^H V L]+ [^H V L]+/, "") : `M${x(0)} ${y(r)}`)).join("")
      const path = deckKit.svg("path", { d, pathLength: 1, class: "mc-chosen dr" }, el.querySelector(".mc-path"))
      path.style.setProperty("--d", sec(T_PATH))
      path.style.setProperty("--t", "0.6s")
      deckKit.followPath(el.querySelector(".mc-run .runner"), path)

    },
  })
})()
