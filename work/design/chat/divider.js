export function bindDivider(handle, { property, initial, min, maximum, direction }) {
  const workspace = document.getElementById("workspace");
  const verticalDrag = handle.getAttribute("aria-orientation") === "horizontal";
  const coordinate = verticalDrag ? "clientY" : "clientX";
  const decreaseKey = verticalDrag ? "ArrowUp" : "ArrowLeft";
  const increaseKey = verticalDrag ? "ArrowDown" : "ArrowRight";
  let preferred = initial;
  let size = initial;
  let max = initial;
  let lower = min;
  let drag;

  function apply(value) {
    size = Math.round(Math.min(max, Math.max(lower, value)));
    workspace.style.setProperty(property, size + "px");
    handle.setAttribute("aria-valuenow", size);
    handle.setAttribute("aria-valuetext", size + " px");
  }

  function refresh() {
    max = Math.max(0, Math.floor(maximum(verticalDrag ? workspace.clientHeight : workspace.clientWidth)));
    lower = Math.min(min, max);
    handle.setAttribute("aria-valuemin", lower);
    handle.setAttribute("aria-valuemax", max);
    apply(preferred);
  }

  function move(value) {
    apply(value);
    preferred = size;
  }

  handle.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    handle.focus({ preventScroll: true });
    handle.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, start: event[coordinate], size };
    document.body.classList.add("resizing");
    document.body.style.setProperty("--resize-cursor", verticalDrag ? "row-resize" : "col-resize");
  };
  handle.onpointermove = event => {
    if (drag?.id === event.pointerId) move(drag.size + direction * (event[coordinate] - drag.start));
  };
  handle.onlostpointercapture = () => {
    drag = undefined;
    document.body.classList.remove("resizing");
    document.body.style.removeProperty("--resize-cursor");
  };
  handle.onkeydown = event => {
    const sizes = { Home: lower, End: max, [decreaseKey]: size - direction * 20, [increaseKey]: size + direction * 20 };
    if (!(event.key in sizes)) return;
    event.preventDefault();
    move(sizes[event.key]);
  };
  refresh();
  return refresh;
}
