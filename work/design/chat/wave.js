const rise = 0.55;
const fall = 0.18;
const floor = 0.12;

export function createWave(track) {
  let bars = [];
  let values = [];
  let frame = 0;

  function layout() {
    const style = getComputedStyle(track);
    const probe = document.createElement("i");
    track.replaceChildren(probe);
    const pitch = probe.getBoundingClientRect().width + parseFloat(style.columnGap || "0");
    const count = Math.max(8, Math.floor(track.clientWidth / Math.max(pitch, 1)));
    probe.remove();
    bars = Array.from({ length: count }, () => document.createElement("i"));
    values = values.slice(-count);
    while (values.length < count) values.unshift(0);
    track.replaceChildren(...bars);
    paint();
  }

  function paint() {
    bars.forEach((bar, index) => {
      bar.style.transform = `scaleY(${floor + (1 - floor) * (values[index] ?? 0)})`;
    });
  }

  function start(level) {
    stop();
    layout();
    const step = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--chat-wave-step")) || 70;
    let shown = 0;
    let last = performance.now();
    const draw = now => {
      const target = level();
      shown += (target - shown) * (target > shown ? rise : fall);
      if (now - last >= step) {
        last = now;
        values.push(shown);
        values.shift();
        paint();
      } else if (bars.length) {
        values[values.length - 1] = shown;
        bars.at(-1).style.transform = `scaleY(${floor + (1 - floor) * shown})`;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function reset() {
    stop();
    values = values.map(() => 0);
    paint();
  }

  return { start, stop, reset };
}
