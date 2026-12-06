deckScene("solution", {
  init(el) {
    const jaws = el.querySelector(".so-jaws")
    const r0 = 108
    const r1 = 164
    const gap = 0.07
    for (let j = 0; j < 6; j += 1) {
      const a0 = (j / 6) * Math.PI * 2 - Math.PI / 2 + gap
      const a1 = ((j + 1) / 6) * Math.PI * 2 - Math.PI / 2 - gap
      const p = (r, a) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`
      const d = `M${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`
      const mid = (a0 + a1) / 2
      const jaw = deckKit.svg("path", { d, class: `so-jaw${j % 2 ? "" : " is-lit"}` }, jaws)
      jaw.style.setProperty("--j", String(j))
      jaw.style.setProperty("--jx", `${(Math.cos(mid) * 44).toFixed(1)}px`)
      jaw.style.setProperty("--jy", `${(Math.sin(mid) * 44).toFixed(1)}px`)
    }
    deckKit.marks(el)
    el.querySelector(".so-mark .mark-path")?.setAttribute("pathLength", "1")
    const flows = el.querySelector(".so-flows")
    const group = deckKit.svg("g", { class: "so-runs only-motion" }, flows)
    const ins = [...el.querySelectorAll(".so-in")].map((path, i) => ({ path, delay: 2.9 + i * 0.4, dur: 1.6, loop: true, r: 7, cls: "so-pulse is-in" }))
    const outs = [...el.querySelectorAll(".so-out")].map((path, i) => ({ path, delay: 3.1 + i * 0.35, dur: 1.4, loop: true, r: 7, cls: "so-pulse" }))
    this.runs = deckKit.runners(group, [...ins, ...outs])
  },
  enter() {
    this.runs?.play()
  },
  leave() {
    this.runs?.stop()
  },
})
