(() => {
  const C30 = Math.cos(Math.PI / 6)
  const pt = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`
  const poly = (points) => `M${points.map(pt).join("L")}Z`
  const line = (points) => `M${points.map(pt).join("L")}`
  const draw = (d, cls, k) => `<path class="fx-draw ${cls}" pathLength="1" style="--k:${k}s" d="${d}"/>`

  const iso = (x, y, z) => [137 + (x - y) * C30 * 14, 130 + ((x + y) / 2 - z) * 14]

  const isoRing = (cx, cy, cz, r, plane) => {
    const points = []
    for (let i = 0; i < 40; i += 1) {
      const a = (i / 40) * Math.PI * 2
      if (plane === "xy") points.push(iso(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz))
      else points.push(iso(cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r))
    }
    return poly(points)
  }

  const arrow = (a, b, k) => {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy)
    const ux = dx / len
    const uy = dy / len
    const head = (p, s) => {
      const bx = p[0] - ux * 9 * s
      const by = p[1] - uy * 9 * s
      return poly([p, [bx - uy * 4, by + ux * 4], [bx + uy * 4, by - ux * 4]])
    }
    return `${draw(line([a, b]), "fx-dim", k)}<path class="fx-in fx-head" style="--k:${k + 0.4}s" d="${head(b, 1)}${head(a, -1)}"/>`
  }

  const geometry = () => {
    const baseTop = poly([iso(4, 0, 2), iso(10, 0, 2), iso(10, 6, 2), iso(4, 6, 2)])
    const baseX = poly([iso(10, 0, 0), iso(10, 6, 0), iso(10, 6, 2), iso(10, 0, 2)])
    const baseY = poly([iso(0, 6, 0), iso(10, 6, 0), iso(10, 6, 2), iso(0, 6, 2)])
    const stepTop = poly([iso(0, 0, 6), iso(4, 0, 6), iso(4, 6, 6), iso(0, 6, 6)])
    const stepX = poly([iso(4, 0, 2), iso(4, 6, 2), iso(4, 6, 6), iso(4, 0, 6)])
    const stepY = poly([iso(0, 6, 2), iso(4, 6, 2), iso(4, 6, 6), iso(0, 6, 6)])
    const outline = line([iso(0, 6, 0), iso(10, 6, 0), iso(10, 0, 0), iso(10, 0, 2), iso(4, 0, 2), iso(4, 0, 6), iso(0, 0, 6), iso(0, 6, 6), iso(0, 6, 0)])
    const creases = `${line([iso(0, 6, 2), iso(4, 6, 2), iso(4, 6, 6)])}${line([iso(4, 6, 2), iso(10, 6, 2), iso(10, 6, 0)])}${line([iso(10, 6, 2), iso(10, 0, 2)])}${line([iso(0, 6, 6), iso(4, 6, 6), iso(4, 0, 6)])}`
    const dimY = 8
    const ext = `${line([iso(0, 6.4, 0), iso(0, dimY + 0.5, 0)])}${line([iso(10, 6.4, 0), iso(10, dimY + 0.5, 0)])}`
    const hole = isoRing(7, 3, 2, 1.35, "xy")
    const holeIn = isoRing(7, 3, 1.35, 1.35, "xy")
    const bore = isoRing(2, 6, 4, 1.05, "xz")
    const lead = [iso(7.9, 3.9, 2), [228, 70]]
    return `
      <g class="fx-grid">${[60, 110, 160, 210, 260].map((v, i) => `<path class="fx-in fx-tick" style="--k:${0.02 * i}s" d="M${v} 22V278M22 ${v}H278"/>`).join("")}</g>
      <g class="fx-solid">
        <path class="fx-in fx-face is-side" style="--k:0.15s" d="${baseY}"/>
        <path class="fx-in fx-face is-front" style="--k:0.2s" d="${baseX}"/>
        <path class="fx-in fx-face is-hot fx-hot" style="--k:0.25s" d="${baseTop}"/>
        <path class="fx-in fx-face is-front" style="--k:0.3s" d="${stepX}"/>
        <path class="fx-in fx-face is-side" style="--k:0.35s" d="${stepY}"/>
        <path class="fx-in fx-face is-top" style="--k:0.4s" d="${stepTop}"/>
        <path class="fx-in fx-hole" style="--k:0.55s" d="${hole}"/>
        <path class="fx-in fx-hole-in" style="--k:0.6s" d="${holeIn}"/>
        <path class="fx-in fx-hole" style="--k:0.6s" d="${bore}"/>
      </g>
      ${draw(outline, "fx-edge", 0.1)}
      ${draw(creases, "fx-crease", 0.3)}
      ${draw(ext, "fx-ext", 0.7)}
      ${arrow(iso(0, dimY, 0), iso(10, dimY, 0), 0.8)}
      ${arrow(iso(10, -1.4, 0), iso(10, -1.4, 2), 0.95)}
      ${draw(line([iso(10, 0, 0), iso(10, -1.9, 0)]) + line([iso(10, 0, 2), iso(10, -1.9, 2)]), "fx-ext", 0.9)}
      ${draw(line([lead[0], [lead[1][0] - 8, lead[1][1] + 10], lead[1]]), "fx-dim", 1.05)}
      <g class="fx-pop" style="--k:1.3s"><circle class="fx-tag" cx="${lead[1][0] + 16}" cy="${lead[1][1] - 2}" r="18"/>
        <circle class="fx-glyph" cx="${lead[1][0] + 16}" cy="${lead[1][1] - 2}" r="8"/><path class="fx-glyph" d="M${lead[1][0] + 7} ${lead[1][1] + 9}L${lead[1][0] + 25} ${lead[1][1] - 13}"/></g>
    `
  }

  const gost = () => {
    const rows = [0, 1, 2, 3]
      .map((i) => `<path class="fx-in fx-text" style="--k:${0.75 + i * 0.06}s" d="M70 ${200 + i * 12}H${150 - (i % 2) * 26}"/>`)
      .join("")
    const stamp = `
      <path class="fx-in fx-stamp" style="--k:0.55s" d="M150 222H244V262H150Z"/>
      ${draw("M150 235H244M150 248H244M182 222V262M214 222V262", "fx-crease", 0.6)}`
    const frame = `
      <path class="fx-in fx-cell" style="--k:1.05s" d="M150 152H246V178H150Z"/>
      ${draw("M176 152V178M216 152V178", "fx-crease", 1.1)}
      <path class="fx-in fx-sym" style="--k:1.2s" d="M163 158V172M155 172H171"/>
      <path class="fx-in fx-sym" style="--k:1.25s" d="M184 165H208"/>
      <path class="fx-in fx-sym" style="--k:1.3s" d="M224 172L231 158L238 172M227 167H235"/>
      ${draw("M150 165H128V140", "fx-dim", 1.15)}`
    const view = `
      <path class="fx-in fx-face is-top" style="--k:0.3s" d="M78 84H120V72H170V84H196V132H170V144H120V132H78Z"/>
      ${draw("M78 84H120V72H170V84H196V132H170V144H120V132H78Z", "fx-edge", 0.3)}
      ${draw("M120 84V132M170 84V132", "fx-crease", 0.45)}
      ${draw("M66 108H208", "fx-axis", 0.5)}
      ${arrow([78, 56], [196, 56], 0.85)}
      ${draw("M78 66V52M196 80V52", "fx-ext", 0.8)}`
    const rough = `<path class="fx-in fx-rough" style="--k:1.4s" d="M206 74L213 88L226 58H240"/>`
    return `
      <path class="fx-in fx-sheet is-back" style="--k:0s" d="M64 34H262V284H64Z"/>
      <path class="fx-in fx-sheet" style="--k:0.08s" d="M44 20H244V272H44Z"/>
      ${draw("M58 30H236V264H58Z", "fx-frame", 0.15)}
      ${view}
      ${stamp}
      ${rows}
      ${frame}
      ${rough}
      <g class="fx-pop" style="--k:1.55s"><circle class="fx-seal" cx="230" cy="40" r="22"/><path class="fx-check" d="M220 40L227 47L241 32"/></g>
    `
  }

  const machine = () => {
    const cx = 150
    const cy = 150
    const r = 96
    const arc = (a0, a1, rr = r) => {
      const p = (a) => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]
      const s = Math.PI + a0 * Math.PI
      const e = Math.PI + a1 * Math.PI
      return `M${pt(p(s))}A${rr} ${rr} 0 0 1 ${pt(p(e))}`
    }
    const bands = [
      [0, 0.58, "is-ok"],
      [0.6, 0.82, "is-warn"],
      [0.84, 1, "is-risk"],
    ]
      .map(([a, b, cls], i) => draw(arc(a, b), `fx-band ${cls}`, 0.2 + i * 0.18))
      .join("")
    const ticks = Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI + (i / 10) * Math.PI
      const r1 = r - 16
      const r2 = r - (i % 5 === 0 ? 30 : 24)
      return `M${pt([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1])}L${pt([cx + Math.cos(a) * r2, cy + Math.sin(a) * r2])}`
    }).join("")
    const wave = []
    for (let x = 0; x <= 480; x += 4) {
      const y = Math.sin(x / 9) * 9 + Math.sin(x / 3.1) * 4 + (Math.abs(((x + 60) % 120) - 60) < 6 ? -12 : 0)
      wave.push([x, 238 + y])
    }
    const leds = [0, 1, 2]
      .map((i) => `<circle class="fx-pop fx-led ${i === 2 ? "is-warn" : "is-ok"}" style="--k:${1.2 + i * 0.1}s" cx="${120 + i * 30}" cy="178" r="7"/>`)
      .join("")
    return `
      <defs><clipPath id="fx-wave-clip"><rect x="36" y="206" width="228" height="64" rx="8"/></clipPath></defs>
      ${draw(arc(0, 1, r + 12), "fx-ring", 0.05)}
      ${bands}
      ${draw(ticks, "fx-crease", 0.5)}
      <g class="fx-needle"><path d="M${cx} ${cy}L${cx - r + 34} ${cy}" class="fx-needle-line"/><circle class="fx-hub" cx="${cx}" cy="${cy}" r="9"/></g>
      ${leds}
      <path class="fx-in fx-panel" style="--k:0.7s" d="M36 214A8 8 0 0 1 44 206H256A8 8 0 0 1 264 214V262A8 8 0 0 1 256 270H44A8 8 0 0 1 36 262Z"/>
      <path class="fx-in fx-limit" style="--k:0.85s" d="M44 222H256"/>
      <g clip-path="url(#fx-wave-clip)"><g class="fx-wave-run">${draw(line(wave), "fx-wave", 0.9)}</g></g>
    `
  }

  const builders = { geometry, gost, machine }

  const mount = (root = document) => {
    for (const host of root.querySelectorAll("[data-factor]")) {
      if (host.dataset.mounted) continue
      const kind = host.dataset.factor
      const build = builders[kind]
      if (!build) continue
      host.dataset.mounted = "1"
      host.classList.add("factor")
      const label = window.deckKit?.t(`factor.${kind}`) ?? kind
      host.innerHTML = `<svg class="factor-art" viewBox="0 0 300 300" aria-hidden="true">${build()}</svg><span class="factor-label">${label}</span>`
      host.setAttribute("role", "img")
      host.setAttribute("aria-label", label)
    }
  }

  window.deckFactors = { mount, kinds: Object.keys(builders) }
  mount(document)
})()
