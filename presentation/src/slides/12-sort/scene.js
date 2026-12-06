(() => {
  const W = 150
  const H = 64
  const MID = 470
  const ROW = 88
  const X0 = 195
  const DX = 245
  const SLOT = { x: 120, y: 756, w: 172, h: 116, gap: 16 }
  const T0 = 0.95
  const STEP = 0.26

  const node = (tag, cls, parent, text) => {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text !== undefined) n.textContent = text
    parent.append(n)
    return n
  }
  const sec = (v) => `${v.toFixed(2)}s`

  const layout = (graph) => {
    const ids = graph.nodes.map((n) => n.operation_id)
    const preds = Object.fromEntries(ids.map((id) => [id, graph.edges.filter((e) => e.after === id).map((e) => e.before)]))
    const layer = {}
    const depth = (id) => (layer[id] ??= preds[id].length ? Math.max(...preds[id].map(depth)) + 1 : 0)
    ids.forEach(depth)
    const pos = {}
    const count = Math.max(...Object.values(layer)) + 1
    for (let l = 0; l < count; l += 1) {
      const row = ids.filter((id) => layer[id] === l)
      row.forEach((id, k) => {
        let y = MID + (k - (row.length - 1) / 2) * ROW
        if (row.length === 1 && preds[id].length === 1) y = pos[preds[id][0]].y
        pos[id] = { x: X0 + l * DX, y }
      })
    }
    return { ids, layer, pos }
  }

  const route = (e, pos, layer, ids) => {
    const a = pos[e.before]
    const b = pos[e.after]
    const tx = b.x - W / 2 - 3
    const blocked = ids.some((id) => layer[id] > layer[e.before] && layer[id] < layer[e.after] && Math.abs(pos[id].y - a.y) < 1)
    if (!blocked) {
      const sx = a.x + W / 2
      const g = tx - sx
      return `M${sx} ${a.y}C${sx + g / 2} ${a.y} ${tx - g / 2} ${b.y} ${tx} ${b.y}`
    }
    const up = b.y < a.y
    const far = Math.abs(b.y - a.y) > H / 2 + 40
    const lane = far ? b.y : a.y + (up ? -1 : 1) * (H / 2 + 30)
    const ex = a.x + (far ? -34 : 20)
    const ey = a.y + (up ? -1 : 1) * (H / 2)
    return `M${ex} ${ey}C${ex} ${lane} ${ex} ${lane} ${ex + 50} ${lane}L${tx - 70} ${lane}C${tx - 35} ${lane} ${tx - 35} ${b.y} ${tx} ${b.y}`
  }

  deckScene("sort", {
    init(el) {
      const graph = window.deckTech.graph
      const { ids, layer, pos } = layout(graph)
      const takeAt = Object.fromEntries(graph.trace.map((t, k) => [t.take, T0 + k * STEP]))
      const edges = el.querySelector(".st-edges")
      graph.edges.forEach((e, i) => {
        const p = deckKit.svg("path", { d: route(e, pos, layer, ids), class: `st-edge dr${e.datum ? " is-datum" : ""}`, pathLength: 1 }, edges)
        p.style.setProperty("--d", sec(0.3 + i * 0.025))
        p.style.setProperty("--t", "0.5s")
        p.style.setProperty("--x", sec(takeAt[e.before]))
      })
      const nodes = el.querySelector(".st-nodes")
      this.badges = {}
      ids.forEach((id) => {
        const { x, y } = pos[id]
        const card = node("div", "st-node", nodes)
        card.style.left = `${x - W / 2}px`
        card.style.top = `${y - H / 2}px`
        card.style.setProperty("--d", sec(0.15 + layer[id] * 0.06))
        card.style.setProperty("--x", sec(takeAt[id]))
        node("b", "", card, id)
        this.badges[id] = node("i", "st-badge", card, String(graph.indegree[id]))
      })
      const slots = el.querySelector(".st-slots")
      graph.sequence.forEach((id, k) => {
        const left = SLOT.x + k * (SLOT.w + SLOT.gap)
        const hole = node("div", "st-slot f", slots)
        hole.style.left = `${left}px`
        hole.style.top = `${SLOT.y}px`
        hole.style.setProperty("--d", sec(0.45 + k * 0.03))
        node("span", "st-slot-n", hole, String(k + 1))
        const mover = node("div", "st-move", slots)
        mover.style.left = `${left}px`
        mover.style.top = `${SLOT.y}px`
        const from = pos[id]
        mover.style.setProperty("--dx", `${(from.x - (left + SLOT.w / 2)).toFixed(1)}px`)
        mover.style.setProperty("--dy", `${(from.y - (SLOT.y + SLOT.h / 2)).toFixed(1)}px`)
        mover.style.setProperty("--d", sec(T0 + k * STEP))
        node("span", "st-slot-n", mover, String(k + 1))
        node("b", "", mover, id)
        node("span", "st-act", mover, el.querySelector("template.st-words")?.content.querySelector(`[data-op="${id}"]`)?.textContent ?? "")
        if (k > 0) {
          const link = node("span", "st-link", slots)
          link.style.left = `${left - SLOT.gap}px`
          link.style.top = `${SLOT.y + SLOT.h / 2}px`
          link.style.setProperty("--d", sec(T0 + k * STEP + 0.3))
        }
      })
      this.chips = el.querySelector(".st-chips")
      this.graph = graph
      deckKit.icons(el)
    },
    queue(ready, fresh) {
      this.chips.textContent = ""
      ready.forEach((id, i) => {
        const chip = node("span", `st-chip${i === 0 ? " is-head" : ""}${fresh.includes(id) ? " is-new" : ""}`, this.chips, id)
        if (deckKit.reduced) chip.classList.remove("is-new")
      })
      this.chips.parentElement.classList.toggle("is-done", !ready.length)
    },
    enter() {
      this.stops?.forEach((stop) => stop())
      const graph = this.graph
      for (const [id, badge] of Object.entries(this.badges)) {
        badge.textContent = String(graph.indegree[id])
        badge.classList.toggle("is-ready", graph.indegree[id] === 0)
      }
      const start = graph.nodes.map((n) => n.operation_id).filter((id) => graph.indegree[id] === 0)
      this.queue(start, [])
      if (deckKit.reduced) return
      this.stops = graph.trace.map((t, k) =>
        deckKit.tween({
          from: 0,
          to: 1,
          dur: 1,
          delay: (T0 + k * STEP + 0.16) * 1000,
          update: () => {},
          done: () => {
            for (const [id, v] of Object.entries(t.indegree)) {
              const badge = this.badges[id]
              if (badge.textContent !== String(v)) {
                badge.textContent = String(v)
                badge.classList.toggle("is-ready", v === 0)
              }
            }
            this.queue(t.ready, t.released)
          },
        }),
      )
    },
    leave() {
      this.stops?.forEach((stop) => stop())
    },
  })
})()
