(() => {
  const S = 3.95
  const OX = 1200
  const OY = 685
  const CA = Math.cos((18 * Math.PI) / 180)
  const SA = Math.sin((18 * Math.PI) / 180)
  const CB = Math.cos((42 * Math.PI) / 180)
  const SB = Math.sin((42 * Math.PI) / 180)
  const CARD = { x: 120, y: 300, w: 660, h: 58, gap: 8 }
  const NODE = { x: 850, y: 455, w: 270, h: 290 }
  const GRID = { x: 830, y: 300, w: 96, h: 40, gap: 8, cols: 3 }
  const TICK = { x: 330, y: 23, step: 16 }

  const P = (x, y, z) => [OX + (x * CA + y * CB) * S, OY + (x * SA - y * SB - z) * S]
  const poly = (pts) => `M${pts.map((p) => P(...p).map((v) => v.toFixed(1)).join(" ")).join("L")}Z`
  const ring = (cx, cy, r, z, n = 32) =>
    Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI), z])
  const rounded = (x0, x1, y0, y1, r, z) => {
    const pts = []
    const corners = [
      [x1 - r, y0 + r, -90],
      [x1 - r, y1 - r, 0],
      [x0 + r, y1 - r, 90],
      [x0 + r, y0 + r, 180],
    ]
    for (const [cx, cy, a0] of corners) {
      for (let k = 0; k <= 6; k += 1) {
        const a = ((a0 + k * 15) * Math.PI) / 180
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z])
      }
    }
    return pts
  }
  const centroid = (pts) => {
    const flat = pts.map((p) => P(...p))
    return [flat.reduce((s, p) => s + p[0], 0) / flat.length, flat.reduce((s, p) => s + p[1], 0) / flat.length]
  }

  const node = (tag, cls, parent, text) => {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text !== undefined) n.textContent = text
    parent.append(n)
    return n
  }

  const sec = (v) => `${v.toFixed(2)}s`

  deckScene("match", {
    init(el) {
      const w3 = window.deckW3
      const tech = window.deckTech
      const elements = w3.elements
      const faces = Object.fromEntries(w3.faces.map((f) => [f.id, f]))
      const [bx, by, bz] = w3.box.high
      const pocket = faces[elements.find((e) => e.strategy === "pocket").face_ids[0]]
      const step = faces[elements.find((e) => e.strategy === "step").face_ids[0]]
      const sx = step.box.low[0]
      const sz = step.level
      const pz = pocket.level
      const pocketEl = elements.find((e) => e.strategy === "pocket")
      const corner = Number(pocketEl.limits.find((r) => r.measure === "corner_radius")?.nominal ?? 0)

      const part = el.querySelector(".mt-part")
      const hits = el.querySelector(".mt-hits")
      const links = el.querySelector(".mt-links")
      const shapes = {
        F5: [[0, 0, 0], [bx, 0, 0], [bx, by, 0], [0, by, 0]],
        F1: [[0, 0, 0], [0, by, 0], [0, by, bz], [0, 0, bz]],
        F2: [[0, 0, bz], [sx, 0, bz], [sx, 0, sz], [bx, 0, sz], [bx, 0, 0], [0, 0, 0]],
        F6: [[bx, 0, sz], [bx, by, sz], [bx, by, 0], [bx, 0, 0]],
        F8: [[sx, 0, bz], [sx, by, bz], [sx, by, sz], [sx, 0, sz]],
        F7: [[sx, 0, sz], [bx, 0, sz], [bx, by, sz], [sx, by, sz]],
        F3: [[0, 0, bz], [sx, 0, bz], [sx, by, bz], [0, by, bz]],
      }
      const [px0, py0] = pocket.box.low
      const [px1, py1] = pocket.box.high
      const opening = rounded(px0, px1, py0, py1, corner, bz)
      shapes[pocket.id] = rounded(px0, px1, py0, py1, corner, pz)
      const holes = elements.filter((e) => e.strategy === "hole").map((e) => faces[e.face_ids[0]])
      for (const h of holes) shapes[h.id] = ring(h.axis_point[0], h.axis_point[1], h.diameter / 2, bz)

      const draw = (d, cls, delay, parent = part) => {
        const p = deckKit.svg("path", { d, class: cls, pathLength: 1 }, parent)
        if (delay !== undefined) p.style.setProperty("--d", sec(delay))
        return p
      }
      draw(poly(shapes.F2), "mt-face is-side dr", 1.0)
      draw(poly(shapes.F6), "mt-face is-side dr", 1.08)
      draw(poly(shapes.F8), "mt-face is-wall dr", 1.12)
      draw(poly(shapes.F7), "mt-face is-top dr", 1.16)
      draw(poly(shapes.F3), "mt-face is-top dr", 1.04)
      draw(poly(opening), "mt-face is-pit dr", 1.24)
      el.querySelector(".mt-pocket-clip").setAttribute("d", poly(opening))
      const floor = draw(poly(shapes[pocket.id]), "mt-face is-floor dr", 1.3)
      floor.setAttribute("clip-path", "url(#mt-pocket-clip)")
      holes.forEach((h, i) => draw(poly(shapes[h.id]), "mt-face is-hole dr", 1.32 + i * 0.04))
      draw(poly(shapes.F5), "mt-hidden dr", 1.4)
      draw(poly(shapes.F1), "mt-hidden dr", 1.44)

      const chips = el.querySelector(".mt-chips")
      const cards = el.querySelector(".mt-cards")
      const order = elements.map((e) => e.element_id)
      const cardY = (g) => CARD.y + g * (CARD.h + CARD.gap)
      const flyAt = (g) => 0.72 + g * 0.045
      const strategies = tech.schema.strategies
      const enumList = el.querySelector(".mt-enum")
      for (const s of strategies) node("li", "", enumList, s)
      const ids = w3.faces.map((f) => Number(f.id.slice(1))).sort((a, b) => a - b)
      el.querySelector(".mt-ids").textContent = `F${ids[0]}…F${ids[ids.length - 1]}`

      elements.forEach((e, g) => {
        const card = node("div", `mt-card${e.element_id === "H04" ? " is-accent" : ""}`, cards)
        card.style.top = `${cardY(g)}px`
        card.style.setProperty("--d", sec(0.62 + g * 0.04))
        card.classList.add("f")
        node("b", "mt-id", card, e.element_id)
        node("span", "mt-type", card, e.feature_type)
        e.rows.forEach((_, k) => {
          const t = node("i", "mt-tick pop", card)
          t.style.left = `${TICK.x + k * TICK.step}px`
          t.style.setProperty("--d", sec(flyAt(g) + 0.5 + k * 0.012))
          t.style.setProperty("--t", "0.3s")
        })
        const land = 2.3 + g * 0.06
        const strat = node("span", "mt-strat pop", card, e.strategy)
        strat.style.setProperty("--d", sec(land))
        const face = node("span", "mt-face-chip pop", card)
        face.style.setProperty("--d", sec(land + 0.08))
        const ok = node("span", "ico", face)
        ok.dataset.icon = "check"
        node("span", "", face, e.face_ids[0] || "box")
      })

      tech.np01.a02.forEach((row, i) => {
        const g = order.indexOf(row.element_id)
        const k = elements[g].rows.indexOf(row.requirement_id)
        const col = i % GRID.cols
        const line = Math.floor(i / GRID.cols)
        const x = GRID.x + col * (GRID.w + GRID.gap)
        const y = GRID.y + line * (GRID.h + GRID.gap)
        const tx = CARD.x + TICK.x + k * TICK.step + 6
        const ty = cardY(g) + TICK.y + 6
        const fly = node("div", "mt-fly", chips)
        fly.style.left = `${x}px`
        fly.style.top = `${y}px`
        fly.style.setProperty("--dx", `${(tx - x - GRID.w / 2).toFixed(1)}px`)
        fly.style.setProperty("--dy", `${(ty - y - GRID.h / 2).toFixed(1)}px`)
        fly.style.setProperty("--md", sec(flyAt(g)))
        const chip = node("span", "mt-chip", fly, row.element_id)
        chip.style.setProperty("--ad", sec(0.18 + i * 0.012))
      })

      const targets = {}
      for (const e of elements) {
        const id = e.face_ids[0]
        if (!id) targets[e.element_id] = { id: null, at: P(0, by, bz) }
        else if (faces[id].type === "cylinder") targets[e.element_id] = { id, at: P(faces[id].axis_point[0], faces[id].axis_point[1], bz) }
        else targets[e.element_id] = { id, at: centroid(shapes[id]) }
      }

      const runners = el.querySelector(".mt-runners")
      const bySlot = elements.map((e, g) => g).sort((a, b) => targets[elements[a].element_id].at[1] - targets[elements[b].element_id].at[1])
      const slot = Object.fromEntries(bySlot.map((g, k) => [g, k]))
      elements.forEach((e, g) => {
        const cy = cardY(g) + CARD.h / 2
        const iy = NODE.y + 64 + g * 18
        const xin = CARD.x + CARD.w
        const d1 = `M${xin} ${cy}C${xin + 50} ${cy} ${NODE.x - 50} ${iy} ${NODE.x} ${iy}`
        const p1 = draw(d1, "mt-link is-in dr", 1.85 + g * 0.03, links)
        p1.style.setProperty("--t", "0.4s")
        const t = targets[e.element_id]
        const oy = NODE.y + 64 + slot[g] * 18
        const ox = NODE.x + NODE.w
        const [tx, ty] = t.at
        const mx = ox + Math.max(60, (tx - ox) * 0.45)
        const d2 = `M${ox} ${oy}C${mx} ${oy} ${mx} ${ty} ${tx.toFixed(1)} ${ty.toFixed(1)}`
        const at = 2.1 + g * 0.06
        const p2 = draw(d2, "mt-link is-out dr", at, links)
        p2.style.setProperty("--t", "0.45s")
        const dot = deckKit.svg("circle", { cx: tx.toFixed(1), cy: ty.toFixed(1), r: 6, class: "mt-dot pop" }, links)
        dot.style.setProperty("--d", sec(at + 0.4))
        const hitShape = t.id ? shapes[t.id] : null
        const hit = hitShape
          ? draw(poly(hitShape), `mt-hit${t.id === "F5" || t.id === "F1" ? " is-hidden" : ""}`, undefined, hits)
          : draw(poly([[0, 0, bz], [0, by, bz], [bx, by, bz], [bx, by, 0], [bx, 0, 0], [0, 0, 0]]), "mt-hit is-hull", undefined, hits)
        hit.style.setProperty("--h", sec(at + 0.35))
        if (t.id === pocket.id) hit.setAttribute("clip-path", "url(#mt-pocket-clip)")
        if (t.id) {
          const label = deckKit.svg("text", { x: (tx + 12).toFixed(1), y: (ty - 12).toFixed(1), class: "mt-label pop" }, links)
          label.textContent = t.id
          label.style.setProperty("--d", sec(at + 0.42))
        }
        if (g % 2 === 0) {
          const r = node("span", "mt-run", runners)
          r.style.offsetPath = `path("${d2}")`
          r.style.setProperty("--d", sec(3.4 + g * 0.22))
        }
      })

      const target = targets.H04.at
      const ping = deckKit.svg("circle", { cx: target[0].toFixed(1), cy: target[1].toFixed(1), r: 26, class: "mt-ping only-motion" }, links)
      ping.style.setProperty("--d", "3.05s")
      deckKit.icons(el)
    },
  })
})()
