(() => {
  const X0 = 64
  const X1 = 780
  const TOP = 10
  const BOTTOM = 320
  const MAX = 8
  const NAMES = { vibration: "Вибрация", temperature: "Температура", load: "Нагрузка" }
  const UNITS = { vibration: "мм/с", temperature: "°C", load: "%" }
  const sec = (v) => `${v.toFixed(2)}s`
  const num = (v) => deckKit.fmt(v, v >= 10 ? 0 : 1)

  deckScene("forecast", {
    init(el) {
      const data = window.deckW6
      if (!data) return
      const [a, b, c] = data.meta.zones
      const svg = el.querySelector(".fc-gost")
      const y = (v) => BOTTOM - (Math.min(v, MAX) / MAX) * (BOTTOM - TOP)
      const bands = [
        ["a", 0, a, "A"],
        ["b", a, b, "B"],
        ["c", b, c, "C"],
        ["d", c, MAX, "D"],
      ]
      bands.forEach(([key, lo, hi, letter], i) => {
        const band = deckKit.svg("rect", { x: X0, y: y(hi), width: X1 - X0, height: y(lo) - y(hi), class: `fc-band is-${key} w` }, svg)
        band.style.setProperty("--d", sec(0.3 + i * 0.08))
        band.style.setProperty("--t", "0.7s")
        const label = deckKit.svg("text", { x: X1 + 46, y: (y(lo) + y(hi)) / 2 + 8, class: `fc-zone is-${key} f` }, svg)
        label.textContent = letter
        label.style.setProperty("--d", sec(0.6 + i * 0.08))
      })
      ;[a, b, c].forEach((v, i) => {
        const tick = deckKit.svg("text", { x: X0 - 12, y: y(v) + 7, class: "fc-tick is-left f" }, svg)
        tick.textContent = num(v)
        tick.style.setProperty("--d", sec(0.6 + i * 0.08))
      })
      const pick = [
        { rec: data.records[0], cls: "is-idle", tag: "холостой ход", at: 0.9 },
        { rec: data.records[1], cls: "", tag: "резание", at: 1.1 },
      ]
      pick.forEach(({ rec, cls, tag, at }) => {
        const n = rec.series.length
        const x = (k) => X0 + (k / Math.max(1, n - 1)) * (X1 - X0)
        const d = rec.series.map((v, k) => `${k ? "L" : "M"}${x(k).toFixed(1)} ${y(v).toFixed(1)}`).join("")
        const line = deckKit.svg("path", { d, pathLength: 1, class: `fc-line ${cls} dr` }, svg)
        line.style.setProperty("--d", sec(at))
        line.style.setProperty("--t", "1.1s")
        if (!cls) {
          rec.series.forEach((v, k) => {
            if (v <= b) return
            const dot = deckKit.svg("circle", { cx: x(k).toFixed(1), cy: y(v).toFixed(1), r: 5, class: "fc-out pop" }, svg)
            dot.style.setProperty("--d", sec(at + (k / n) * 1.1 + 0.05))
          })
        }
        const last = rec.series[n - 1]
        const label = deckKit.svg("text", { x: X0 + 12, y: Math.max(y(Math.max(...rec.series.slice(0, 12))) - 14, TOP + 24), class: `fc-tag ${cls} f` }, svg)
        label.textContent = tag
        label.style.setProperty("--d", sec(at + 0.3))
        void last
      })

      const host = el.querySelector(".fc-trends")
      ;["vibration", "temperature", "load"].forEach((key, i) => {
        const bins = data.history[key]
        const peak = Math.max(...bins.map((item) => item.share))
        const card = document.createElement("div")
        card.className = `fc-trend${peak < 0.5 ? " is-weak" : ""}`
        card.style.setProperty("--d", sec(1.7 + i * 0.12))
        const name = document.createElement("p")
        name.className = "fc-trend-name"
        name.textContent = `${NAMES[key]} растёт`
        const value = document.createElement("p")
        value.className = "fc-trend-value"
        const big = document.createElement("b")
        big.textContent = `${Math.round(bins[bins.length - 1].share * 100)} %`
        const note = document.createElement("span")
        note.textContent = "отказов за сутки"
        value.append(big, note)
        card.append(name, value)
        const plot = deckKit.svg("svg", { viewBox: "0 0 240 110" }, card)
        const w = 240
        const h = 96
        const px = (k) => (k / (bins.length - 1)) * w
        const py = (v) => 8 + h - v * h
        const pts = bins.map((item, k) => [px(k), py(item.share)])
        const curve = pts.map(([p, q], k) => `${k ? "L" : "M"}${p.toFixed(1)} ${q.toFixed(1)}`).join("")
        const area = deckKit.svg("path", { d: `${curve}L${w} ${8 + h}L0 ${8 + h}Z`, class: "fc-area" }, plot)
        area.style.setProperty("--d", sec(2.1 + i * 0.12))
        deckKit.svg("line", { x1: 0, x2: w, y1: 8 + h, y2: 8 + h, class: "fc-axis" }, plot)
        const line = deckKit.svg("path", { d: curve, pathLength: 1, class: "fc-curve dr" }, plot)
        line.style.setProperty("--d", sec(1.9 + i * 0.12))
        line.style.setProperty("--t", "0.8s")
        const [ex, ey] = pts[pts.length - 1]
        const end = deckKit.svg("circle", { cx: ex, cy: ey, r: 6, class: "fc-end pop" }, plot)
        end.style.setProperty("--d", sec(2.6 + i * 0.12))
        host.append(card)
        void UNITS
      })
    },
  })
})()
