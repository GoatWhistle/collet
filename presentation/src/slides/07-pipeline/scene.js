(() => {
  const STEP = 200
  const X0 = 260
  const XS = Array.from({ length: 8 }, (_, k) => X0 + k * STEP)
  const BELT = 700
  const CYCLE = 1.7
  const MOVE = 0.55
  const START = 1.6

  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
  const clamp = (x) => Math.min(1, Math.max(0, x))
  const bump = (x) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x))

  const plate = (raw) => `
    <path class="it-shadow" d="M-58 4H52L60 -4H-50Z"/>
    <path class="it-front${raw ? " is-raw" : ""}" d="M-54 -34H32V0H-54Z"/>
    <path class="it-side${raw ? " is-raw" : ""}" d="M32 -34L54 -54V-20L32 0Z"/>
    <path class="it-top${raw ? " is-raw" : ""}" d="M-54 -34L-32 -54H54L32 -34Z"/>`
  const features = `
    <path class="it-pocket" d="M-22 -39L-12 -49H22L12 -39Z"/>
    <ellipse class="it-hole" cx="-38" cy="-39" rx="6" ry="2.6"/>
    <ellipse class="it-hole" cx="36" cy="-49" rx="6" ry="2.6"/>
    <ellipse class="it-hole is-big" cx="22" cy="-39" rx="7.5" ry="3.2"/>`
  const outline = `
    <path class="it-ghost" d="M-22 -39L-12 -49H22L12 -39Z"/>
    <ellipse class="it-ghost" cx="22" cy="-39" rx="7.5" ry="3.2"/>`
  const chip = (x, y, text, cls = "") => `<g class="it-chip${cls}" transform="translate(${x} ${y})"><rect x="-30" y="-15" width="60" height="30" rx="8"/><text y="7">${text}</text></g>`

  const STATES = [
    () => plate(true),
    () => `${plate()}<path class="it-wire" d="M-54 -34L-32 -54H54L32 -34ZM-54 -34V0H32V-34M32 0L54 -20V-54"/><circle class="it-dot" cx="-11" cy="-44" r="4"/><circle class="it-dot" cx="-11" cy="-17" r="4"/><circle class="it-dot" cx="43" cy="-27" r="4"/><path class="it-net" d="M-11 -44L-11 -17L43 -27Z"/>`,
    () => `${plate()}${outline}<path class="it-dim" d="M-54 -70H32M-54 -78V-62M32 -78V-62"/>${chip(-11, -96, "±0,1")}`,
    () => `${plate()}${outline}<path class="it-lead" d="M2 -44L-20 -84M22 -39L40 -84"/>${chip(-26, -98, "P01")}${chip(42, -98, "H04", " is-hot")}`,
    () => `${plate()}${features}${chip(8, -92, "OP30")}`,
    () => `${plate()}${features}<path class="it-arrow" d="M-26 -96L0 -96M12 -96L38 -96"/><circle class="it-node" cx="-36" cy="-96" r="9"/><circle class="it-node" cx="6" cy="-96" r="9"/><circle class="it-node is-hot" cx="46" cy="-96" r="9"/>`,
    () => `${plate()}${features}${chip(6, -92, "M01", " is-hot")}`,
    () => `${plate()}${features}<circle class="it-ok-bg" cx="6" cy="-94" r="18"/><path class="it-ok" d="M-3 -94L3 -88L15 -101"/>`,
    () => `<g class="it-docs"><path class="it-sheet" d="M-30 -104H30V-4H-30Z" transform="translate(14 -8)"/><path class="it-sheet" d="M-30 -104H30V-4H-30Z" transform="translate(7 -4)"/><path class="it-sheet" d="M-30 -104H30V-4H-30Z"/><path class="it-band" d="M-22 -94H22V-84H-22Z"/><path class="it-lines" d="M-22 -72H22M-22 -60H22M-22 -48H12M-22 -36H22M-22 -24H6"/></g>`,
  ]

  deckScene("pipeline", {
    init(el) {
      const art = el.querySelector(".cv-art")
      const legs = [140, 520, 960, 1400, 1780]
      const bolts = Array.from({ length: 30 }, (_, i) => `<circle class="cv-bolt" cx="${110 + i * 58}" cy="${BELT + 25}" r="3"/>`).join("")
      el.querySelector(".cv-frame").innerHTML = `
        <path class="cv-floor dr" pathLength="1" style="--d:0.1s;--t:0.9s" d="M40 912H1880"/>
        <g class="cv-legs f" style="--d:0.3s">
          ${legs.map((x) => `<path class="cv-leg" d="M${x - 8} ${BELT + 50}H${x + 8}V900H${x - 8}Z"/><path class="cv-foot" d="M${x - 28} 898H${x + 28}V910H${x - 28}Z"/>`).join("")}
          <path class="cv-leg" d="M140 852H1780V862H140Z"/>
        </g>
        <g class="cv-belt-in f" style="--d:0.2s">
          <path class="cv-belt" d="M80 ${BELT}H1840A26 26 0 0 1 1840 ${BELT + 52}H80A26 26 0 0 1 80 ${BELT}Z"/>
          <path class="cv-cleats" d="M80 ${BELT + 1}H1840"/>
          <path class="cv-rail" d="M88 ${BELT + 14}H1832A12 12 0 0 1 1832 ${BELT + 38}H88A12 12 0 0 1 88 ${BELT + 14}Z"/>
          ${bolts}
          ${[80, 1840].map((x) => `<g transform="translate(${x} ${BELT + 26})"><circle class="cv-wheel" r="22"/><path class="cv-spoke" d="M-15 0H15M0 -15V15"/><circle class="cv-axle" r="4"/></g>`).join("")}
        </g>`
      el.querySelector(".cv-stations").innerHTML = XS.map(
        (x, k) => `<g class="cv-station" style="--k:${k}">
          <path class="cv-post" d="M${x - 78} 470H${x - 68}V${BELT}H${x - 78}ZM${x + 68} 470H${x + 78}V${BELT}H${x + 68}Z"/>
          <path class="cv-beam" d="M${x - 40} 0L${x + 40} 0L${x + 64} 0L${x - 64} 0Z" data-x="${x}"/>
          <g class="cv-head" data-x="${x}">
            <path class="cv-carriage" d="M${x - 24} 470H${x + 24}V494H${x - 24}Z"/>
            <path class="cv-spindle" d="M${x - 11} 494H${x + 11}V536H${x - 11}Z"/>
            <path class="cv-collar" d="M${x - 14} 526H${x + 14}V534H${x - 14}Z"/>
            <path class="cv-tool" d="M${x - 5} 536H${x + 5}L${x} 552Z"/>
            <circle class="cv-flash" cx="${x}" cy="556" r="10"/>
          </g>
          <path class="cv-house" d="M${x - 90} 316A16 16 0 0 1 ${x - 74} 300H${x + 74}A16 16 0 0 1 ${x + 90} 316V454A16 16 0 0 1 ${x + 74} 470H${x - 74}A16 16 0 0 1 ${x - 90} 454Z"/>
          <path class="cv-lamp" d="M${x - 30} 462H${x + 30}V466H${x - 30}Z"/>
        </g>`,
      ).join("")
      const row = el.querySelector(".cv-row")
      this.items = Array.from({ length: 10 }, () => {
        const g = deckKit.svg("g", { class: "cv-item" }, row)
        g.innerHTML = STATES.map((s, k) => `<g class="it-state" data-s="${k}">${s()}</g>`).join("")
        return { g, layers: [...g.querySelectorAll(".it-state")], shown: -1 }
      })
      this.heads = [...el.querySelectorAll(".cv-head")]
      this.beams = [...el.querySelectorAll(".cv-beam")]
      this.lamps = [...el.querySelectorAll(".cv-lamp")]
      this.flashes = [...el.querySelectorAll(".cv-flash")]
      this.labels = [...el.querySelectorAll(".cv-labels li")]
      this.cleats = el.querySelector(".cv-cleats")
      this.spokes = [...el.querySelectorAll(".cv-spoke")]
      this.draw(0, true)
    },
    show(item, state) {
      if (item.shown === state) return
      item.layers.forEach((layer, k) => layer.classList.toggle("is-on", k === state))
      item.shown = state
    },
    draw(time, still) {
      const local = still ? 0 : Math.max(0, time - START)
      const n = Math.floor(local / CYCLE)
      const phase = still ? 1 : (local % CYCLE) / CYCLE
      const travel = local > 0 ? ease(clamp(phase / MOVE)) : 0
      const dwell = local > 0 ? clamp((phase - MOVE) / (1 - MOVE)) : 1
      const press = local > 0 ? bump((dwell - 0.05) / 0.75) : 0
      this.items.forEach((item, i) => {
        const slot = ((i + n) % 10) - 2
        const q = slot + (local > 0 ? travel : 0)
        const x = X0 + q * STEP
        const done = local > 0 && phase >= MOVE && dwell >= 0.42 ? 1 : 0
        const state = slot + 1 + done
        this.show(item, Math.max(0, Math.min(state, 8)))
        const fade = q > 7.6 ? clamp(1 - (q - 7.6) / 0.4) : q < -1 ? clamp(q + 2) : 1
        item.g.setAttribute("transform", `translate(${x.toFixed(1)} ${BELT}) scale(1.22)`)
        item.g.style.opacity = fade.toFixed(3)
      })
      const drop = press * 30
      this.heads.forEach((head) => head.setAttribute("transform", `translate(0 ${drop.toFixed(1)})`))
      this.beams.forEach((beam) => {
        const x = Number(beam.dataset.x)
        const top = 556 + drop
        beam.setAttribute("d", `M${x - 6} ${top}H${x + 6}L${x + 62} ${BELT - 2}H${x - 62}Z`)
        beam.style.opacity = (press * 0.9).toFixed(3)
      })
      this.flashes.forEach((flash) => {
        flash.style.opacity = (press ** 3).toFixed(3)
      })
      this.lamps.forEach((lamp) => lamp.classList.toggle("is-on", press > 0.15))
      this.labels.forEach((label) => label.classList.toggle("is-busy", press > 0.15))
      const shift = (n + travel) * STEP
      this.cleats.style.strokeDashoffset = String(-shift)
      this.spokes.forEach((s) => s.setAttribute("transform", `rotate(${((shift / 22) * 57.3) % 360})`))
    },
    enter() {
      cancelAnimationFrame(this.frame)
      if (deckKit.reduced) return this.draw(0, true)
      const begin = performance.now()
      const tick = (now) => {
        this.draw((now - begin) / 1000, false)
        this.frame = requestAnimationFrame(tick)
      }
      this.frame = requestAnimationFrame(tick)
    },
    leave() {
      cancelAnimationFrame(this.frame)
    },
  })
})()
