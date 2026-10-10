# Motion recipes

Copy-ready snippets for the deck engine. Selectors in `style.css` are scoped with the slide `id`.
Working examples: `src/slides/01-cover` (letters, line draw, runner), `03-solution` (pipeline,
steps, `data-at`), `04-measured` (count-up, bars from data), `05-final-qr` (QR).

## Group choreography

```html
<div class="pipeline" style="--d:0.4s">
  <b class="a">Вход</b>
  <span class="caption a" style="--d:0.55s">что приходит</span>
</div>
```

`--d` is inherited, so children of a group share its delay unless they set their own.

## Steps that land on speech

```html
<section class="slide" id="mechanics" data-steps="2">
  <p class="claim" data-s="1">Шаг первый, появляется на первом нажатии</p>
  <p class="claim" data-s="2">Шаг второй</p>
  <span class="node" data-at="1">подсвечен только на шаге 1</span>
  <p class="hint" data-until="0">видно только до первого нажатия</p>
</section>
```

```css
#mechanics .node.at { scale: 1.2; }
```

## Line drawing and a runner

```html
<div class="flow">
  <svg viewBox="0 0 1680 200">
    <path class="trace dr" pathLength="1" style="--d:0.3s;--t:1.2s" d="M0 100 H1680" />
  </svg>
  <span class="runner only-motion" style="--d:1.5s;--t:2.4s;--loop:infinite"></span>
</div>
```

```css
#flow-slide .flow { position: absolute; left: var(--gutter); top: 420px; width: 1680px; height: 200px; }
```

```js
deckScene("flow-slide", {
  init(el) {
    deckKit.followPath(el.querySelector(".runner"), el.querySelector(".flow path"))
  },
})
```

The box holding the runner must have the same pixel size as the SVG viewBox, so path coordinates
map one to one.

## Count-up and bars from data

```html
<span class="num count" data-num="ours_metric"></span>
<i class="bar-fill" data-bar="ours_metric"></i>
```

`04-measured/scene.js` reads `data-value` written by the build and sets `--w` on each bar; the bar
grows with a keyframe from `scaleX(0)` to `scaleX(var(--w))`.

## Seeded generative scene

```js
deckScene("data-cloud", {
  init(el) {
    const random = deckKit.rng(7)
    const svg = el.querySelector(".cloud")
    for (let i = 0; i < 120; i += 1) {
      const dot = deckKit.svg("circle", { cx: random() * 1680, cy: random() * 520, r: 4, class: "dot" }, svg)
      dot.style.setProperty("--d", `${0.2 + random() * 0.8}s`)
      dot.classList.add("pop")
    }
  },
})
```

## Tween an attribute

```js
deckScene("settle", {
  enter(el) {
    const node = el.querySelector(".marker")
    this.stop?.()
    this.stop = deckKit.tween({
      from: 0,
      to: 1,
      dur: 1800,
      curve: "out",
      update: (t) => node.setAttribute("cx", String(800 + Math.sin(t * 18) * 160 * (1 - t))),
    })
  },
  leave() {
    this.stop?.()
  },
})
```

A decaying oscillation that settles on its target: the calibration cover pattern. With reduced
motion the tween calls `update(1)` once and the marker is drawn at rest.

## Letters

```js
deckScene("cover", {
  init(el) {
    deckKit.letters(el.querySelector(".cover-name"))
  },
})
```

```css
#cover .cover-name span { display: inline-block; }
#cover.play .cover-name span {
  animation: deck-rise 0.6s var(--ease-out) calc(var(--d, 0s) + var(--i, 0) * 0.035s) both;
}
```

## QR with the product mark

```html
<div class="qr" data-qr="https://github.com/{{REPO}}" data-label="QR: репозиторий" data-delay="0.5">
  <svg class="qr-mark pop" style="--d:2.2s" viewBox="0 0 64 64"><use href="#product-mark" /></svg>
</div>
```

The mark needs a light plate behind it inside the 7×7 cleared center; keep it under 20% of the
QR side so level H still recovers the hidden modules.

## Slide-specific keyframes

Name them with the slide id to avoid collisions: `@keyframes measured-grow`. Generic ones live in
`src/core/css/motion.css`: `deck-rise`, `deck-fade`, `deck-scale`, `deck-pop`, `deck-wipe`,
`deck-draw`, `deck-run`, `deck-ping`.
