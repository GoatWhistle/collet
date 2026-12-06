deckScene("operations", {
  init(el) {
    const svg = el.querySelector(".op-leads")
    const cards = [...el.querySelectorAll(".op-call")]
    const delay = (card) => parseFloat(card.style.getPropertyValue("--d")) || 0
    const order = [...cards].sort((a, b) => delay(a) - delay(b))
    this.pins = order.map((card, i) => {
      const n = String(i + 1)
      const badge = document.createElement("span")
      badge.className = "op-num"
      badge.textContent = n
      card.querySelector(".op-top").prepend(badge)
      const hot = card.classList.contains("is-hot")
      const at = delay(card)
      const pin = deckKit.svg("g", { class: `op-pin${hot ? " is-hot" : ""}` }, svg)
      const halo = deckKit.svg("circle", { r: 24, class: "op-halo only-motion" }, pin)
      halo.style.setProperty("--d", `${(at + 0.5).toFixed(2)}s`)
      const body = deckKit.svg("g", { class: "op-pin-body pop" }, pin)
      body.style.setProperty("--d", `${(at + 0.12).toFixed(2)}s`)
      deckKit.svg("circle", { r: 20, class: "op-pin-disc" }, body)
      const label = deckKit.svg("text", { y: 7, class: "op-pin-text" }, body)
      label.textContent = n
      return { pin, key: card.dataset.anchor }
    })
    this.place = () => {
      const anchors = window.deckWorld?.anchors
      if (!anchors) return false
      let placed = false
      for (const { pin, key } of this.pins) {
        const point = anchors[key]
        if (!point) continue
        placed = true
        pin.setAttribute("transform", `translate(${point[0].toFixed(1)} ${point[1].toFixed(1)})`)
      }
      return placed
    }
  },
  enter() {
    cancelAnimationFrame(this.frame)
    const tick = () => {
      const placed = this.place()
      if (deckKit.reduced && placed) return
      this.frame = requestAnimationFrame(tick)
    }
    tick()
  },
  leave() {
    cancelAnimationFrame(this.frame)
  },
})
