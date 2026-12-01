export function bindDivider(handle, { property, initial, min, maximum, direction }) {
  const workspace = document.getElementById("workspace");
  let preferred = initial;
  let size = initial;
  let drag;

  function refresh() {
    const max = Math.max(min, maximum(workspace.clientWidth));
    size = Math.round(Math.min(max, Math.max(min, preferred)));
    workspace.style.setProperty(property, size + "px");
    handle.setAttribute("aria-valuemin", min);
    handle.setAttribute("aria-valuemax", max);
    handle.setAttribute("aria-valuenow", size);
    handle.setAttribute("aria-valuetext", size + " px");
  }

  function move(value) {
    preferred = Math.max(min, Math.min(maximum(workspace.clientWidth), value));
    refresh();
  }

  handle.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    handle.focus({ preventScroll: true });
    handle.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, size };
    document.body.classList.add("resizing");
  };
  handle.onpointermove = event => {
    if (drag?.id === event.pointerId) move(drag.size + direction * (event.clientX - drag.x));
  };
  handle.onlostpointercapture = () => {
    drag = undefined;
    document.body.classList.remove("resizing");
  };
  handle.onkeydown = event => {
    const sizes = { Home: min, End: maximum(workspace.clientWidth), ArrowLeft: size - direction * 20, ArrowRight: size + direction * 20 };
    if (!(event.key in sizes)) return;
    event.preventDefault();
    move(sizes[event.key]);
  };
  refresh();
  return refresh;
}
