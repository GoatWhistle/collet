const paths = {
  unfold: '<path d="m8 3 4 3 4-3 5 3v15l-5-3-4 3-4-3-5 3V6z"/><path d="M8 3v15M16 3v15"/>',
  turn: '<path d="m9 3-4 4 4 4M5 7h10a6 6 0 0 1 0 12h-3"/>',
  print:
    '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6zM18 12h.01"/>',
}

export const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style="stroke-width: var(--icon-stroke)" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.unfold}</svg>`
