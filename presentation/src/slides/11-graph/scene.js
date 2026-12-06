(() => {
  const W = 236
  const H = 112
  const MID = 640
  const ROW = 136
  const X0 = 238
  const DX = 296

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
      return { d: `M${sx} ${a.y}C${sx + g / 2} ${a.y} ${tx - g / 2} ${b.y} ${tx} ${b.y}`, lane: null }
    }
    const up = b.y < a.y
    const far = Math.abs(b.y - a.y) > H / 2 + 60
    const lane = far ? b.y : a.y + (up ? -1 : 1) * (H / 2 + 52)
    const ex = a.x + (far ? -44 : 26)
    const ey = a.y + (up ? -1 : 1) * (H / 2)
    const d = `M${ex} ${ey}C${ex} ${lane} ${ex} ${lane} ${ex + 70} ${lane}L${tx - 90} ${lane}C${tx - 45} ${lane} ${tx - 45} ${b.y} ${tx} ${b.y}`
    return { d, lane }
  }

  deckScene("graph", {
    init(el) {
      const graph = window.deckTech.graph
      const { ids, layer, pos } = layout(graph)
      this.badges = {}
      this.edges = []
      const nodes = el.querySelector(".gr-nodes")
      const words = el.querySelector("template.gr-words")?.content
      const say = (attr, key, fallback) => words?.querySelector(`[${attr}="${key}"]`)?.textContent ?? fallback
      ids.forEach((id) => {
        const n = graph.nodes.find((o) => o.operation_id === id)
        const { x, y } = pos[id]
        const card = node("div", `gr-node s${n.elements.length ? "" : " is-shop"}`, nodes)
        card.style.left = `${x - W / 2}px`
        card.style.top = `${y - H / 2}px`
        card.style.setProperty("--d", sec(0.2 + layer[id] * 0.11))
        node("b", "gr-id", card, id)
        node("span", "gr-sub", card, say("data-op", id, n.elements.join(" ")))
        const badge = node("i", "gr-badge", card, "0")
        this.badges[id] = badge
      })

      const edgesG = el.querySelector(".gr-edges")
      const heads = el.querySelector(".gr-heads")
      const tags = el.querySelector(".gr-tags")
      const runners = el.querySelector(".gr-runners")
      const groups = []
      for (const e of graph.edges) {
        const last = groups[groups.length - 1]
        if (last && last.source === e.source) last.edges.push(e)
        else groups.push({ source: e.source, edges: [e] })
      }
      const starts = [0.9, 1.4, 1.8, 2.0, 2.4]
      groups.forEach((g, gi) => {
        const base = starts[gi] ?? 0.9 + gi * 0.4
        const routes = []
        g.edges.forEach((e, i) => {
          const r = route(e, pos, layer, ids)
          routes.push(r)
          const kind = e.datum ? " is-datum" : e.kind === "requires" ? " is-requires" : ""
          const p = deckKit.svg("path", { d: r.d, class: `gr-edge dr${kind}`, pathLength: 1 }, edgesG)
          const at = base + i * 0.08
          p.style.setProperty("--d", sec(at))
          p.style.setProperty("--t", "0.5s")
          const b = pos[e.after]
          const tx = b.x - W / 2 - 3
          const head = deckKit.svg("path", { d: `M${tx - 13} ${b.y - 8}L${tx} ${b.y}L${tx - 13} ${b.y + 8}Z`, class: `gr-head pop${kind}` }, heads)
          head.style.setProperty("--d", sec(at + 0.42))
          head.style.setProperty("--t", "0.25s")
          this.edges.push({ after: e.after, at: at + 0.45 })
          if (i === 0 || e.kind === "requires") {
            const run = node("span", `gr-run${e.datum ? " is-datum" : ""}`, runners)
            run.style.offsetPath = `path("${r.d}")`
            run.style.setProperty("--d", sec(3.2 + gi * 0.35))
          }
        })
        const label = say("data-src", g.source.split(":")[0], g.source.split(":")[0])
        const befores = new Set(g.edges.map((e) => e.before))
        const afters = new Set(g.edges.map((e) => e.after))
        let tx
        let ty
        if (g.edges.length > 1 && befores.size === 1) {
          const src = pos[g.edges[0].before]
          const lanes = routes.map((r) => r.lane).filter((v) => v !== null)
          if (lanes.length) {
            tx = src.x + DX * 1.1
            ty = Math.min(...lanes) - 30
          } else {
            tx = src.x
            ty = src.y + H / 2 + 26
          }
        } else if (g.edges.length > 1 && afters.size === 1) {
          const dst = pos[g.edges[0].after]
          tx = dst.x - DX * 0.85
          ty = Math.min(...g.edges.map((e) => pos[e.before].y)) - 10
        } else {
          const probe = deckKit.svg("path", { d: routes[0].d }, heads)
          const mid = probe.getPointAtLength(probe.getTotalLength() / 2)
          probe.remove()
          tx = mid.x
          ty = mid.y + H / 2 + 26
        }
        const tag = node("span", `gr-tag pop${g.edges.some((e) => e.datum) ? " is-datum" : ""}`, tags, label)
        tag.style.left = `${Math.round(tx - tag.offsetWidth / 2)}px`
        tag.style.top = `${Math.round(ty - tag.offsetHeight / 2)}px`
        tag.style.setProperty("--d", sec(base + 0.3))
      })
      this.indegree = graph.indegree
      this.ease = getComputedStyle(document.documentElement).getPropertyValue("--ease-out").trim()
    },
    enter() {
      this.stops?.forEach((stop) => stop())
      const counts = Object.fromEntries(Object.keys(this.badges).map((id) => [id, 0]))
      for (const [id, badge] of Object.entries(this.badges)) {
        badge.textContent = "0"
        badge.classList.toggle("is-zero", true)
      }
      this.stops = this.edges.map((e) =>
        deckKit.tween({
          from: 0,
          to: 1,
          dur: 1,
          delay: e.at * 1000,
          update: () => {},
          done: () => {
            counts[e.after] += 1
            const badge = this.badges[e.after]
            badge.textContent = String(counts[e.after])
            badge.classList.toggle("is-zero", false)
            if (!deckKit.reduced) badge.animate([{ transform: "scale(1.45)" }, { transform: "scale(1)" }], { duration: 320, easing: this.ease || "ease-out" })
          },
        }),
      )
    },
    leave() {
      this.stops?.forEach((stop) => stop())
    },
  })
})()
