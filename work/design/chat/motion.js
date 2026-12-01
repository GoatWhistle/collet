const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const tokens = getComputedStyle(document.documentElement);
const active = new Map();

export function stopMotion(node) {
  active.get(node)?.cancel();
}

export function motion(node, keyframes, duration = "--dur-base", curve = "--ease-out") {
  stopMotion(node);
  if (reduced.matches) return Promise.resolve(true);
  const animation = node.animate(keyframes, {
    duration: parseFloat(tokens.getPropertyValue(duration)),
    easing: tokens.getPropertyValue(curve).trim(),
  });
  active.set(node, animation);
  return animation.finished.then(() => true, () => false).finally(() => {
    if (active.get(node) === animation) active.delete(node);
  });
}

reduced.addEventListener("change", () => {
  if (reduced.matches) for (const animation of active.values()) animation.finish();
});

export function appear(node, offset = "translateY(6px)", duration = "--dur-base") {
  return motion(node, [{ opacity: 0, transform: offset }, { opacity: 1, transform: "none" }], duration);
}
