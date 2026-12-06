deckScene("reuse", {
  init(el) {
    const jaws = el.querySelector(".ru-jaws")
    for (let j = 0; j < 6; j += 1) {
      const a0 = (j / 6) * Math.PI * 2 - Math.PI / 2 + 0.07
      const a1 = ((j + 1) / 6) * Math.PI * 2 - Math.PI / 2 - 0.07
      const p = (r, a) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`
      const mid = (a0 + a1) / 2
      const jaw = deckKit.svg("path", { d: `M${p(164, a0)}A164 164 0 0 1 ${p(164, a1)}L${p(108, a1)}A108 108 0 0 0 ${p(108, a0)}Z`, class: `ru-jaw${j % 2 ? "" : " is-lit"}` }, jaws)
      jaw.style.setProperty("--j", String(j))
      jaw.style.setProperty("--jx", `${(Math.cos(mid) * 70).toFixed(1)}px`)
      jaw.style.setProperty("--jy", `${(Math.sin(mid) * 70).toFixed(1)}px`)
    }
    deckKit.marks(el)
    const cx = 960
    const cy = 620
    const rx = 640
    const ry = 290
    const hub = [960, 614]
    const angles = [180, 140, 220, 100, 260, 60, 300, 20, 340]
    const links = el.querySelector(".ru-links")
    const web = el.querySelector(".ru-web")
    const tracks = deckKit.svg("g", { class: "ru-tracks" }, web)
    const dots = deckKit.svg("g", { class: "ru-dots only-motion" }, web)
    const items = []
    const chips = el.querySelectorAll(".ru-chips li")
    chips.forEach((chip, i) => {
      const a = (angles[i] * Math.PI) / 180
      const x = cx + Math.cos(a) * rx
      const y = cy - Math.sin(a) * ry
      const upper = angles[i] < 180
      const travel = i === 0 ? `M${cx - rx - 60} ${cy}L${x.toFixed(1)} ${y.toFixed(1)}` : `M${cx - rx} ${cy}A${rx} ${ry} 0 0 ${upper ? 1 : 0} ${x.toFixed(1)} ${y.toFixed(1)}`
      const wave = Math.ceil(i / 2)
      const start = 0.55 + wave * 0.12
      const fly = i === 0 ? 0.3 : 0.5 + (Math.abs(180 - angles[i]) / 160) * 0.45
      const track = deckKit.svg("path", { d: travel, class: "ru-track" }, tracks)
      items.push({ path: track, delay: start, dur: fly, loop: false, r: 9, cls: "ru-flow" })
      chip.style.left = `${x.toFixed(1)}px`
      chip.style.top = `${y.toFixed(1)}px`
      chip.style.setProperty("--d", `${(start + fly - 0.12).toFixed(2)}s`)
      const dx = hub[0] - x
      const dy = hub[1] - y
      const len = Math.hypot(dx, dy)
      const end = [hub[0] - (dx / len) * 184, hub[1] - (dy / len) * 184]
      const d = `M${x.toFixed(1)} ${y.toFixed(1)}L${end[0].toFixed(1)} ${end[1].toFixed(1)}`
      const link = deckKit.svg("path", { d, pathLength: 1, class: "ru-link dr" }, links)
      link.style.setProperty("--d", `${(start + fly + 0.05).toFixed(2)}s`)
      link.style.setProperty("--t", "0.6s")
      items.push({ path: link, delay: 2.6 + i * 0.27, dur: 1.1, loop: true, r: 6, cls: "ru-pulse" })
    })
    this.runs = deckKit.runners(dots, items)
  },
  enter() {
    this.runs?.play()
  },
  leave() {
    this.runs?.stop()
  },
})
