const paths = {
  peak: '<path fill="currentColor" stroke="none" d="M0 21 11 2h3l-4 7-1-2-7 14zm4 0 7-11 3 5 2-3 5 9h-5l-5-7-4 7zm12-12 2-3 8 15h-3z"/><path stroke="none" fill="#ffcb22" d="m13 9 3-5 1 2-3 5z"/>',
  fire: '<path fill="#ff9636" stroke="none" d="M11 0c2 6-4 8-4 12-1-1-2-2-2-4-7 11 3 17 9 15 8-2 9-11 5-15 0 2-1 3-2 3 1-5-3-9-6-11"/><path fill="#ffec9d" stroke="none" d="M12 23c-6-2-2-7 1-11 0 4 7 8-1 11"/>',
  star: '<path stroke="#ffe194" fill="#ffbe13" d="m12 1 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/>',
  volume: '<path fill="currentColor" d="M2 9h4l5-5v16l-5-5H2z"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path fill="currentColor" d="M2 9h4l5-5v16l-5-5H2z"/><path d="m16 9 6 6m0-6-6 6"/>',
  gear: '<path d="M10 2h4l.6 2.5 2 .9 2.4-1.1 2.7 3.2-1.6 2 .3 2.3 2 1.6-1.4 4-2.6-.1-1.7 1.5-.3 2.7H8l-.4-2.7-1.7-1.5-2.6.1-1.4-4 2-1.6.3-2.3-1.6-2 2.7-3.2 2.3 1.1 2-.9z"/><circle cx="12" cy="12" r="3.5"/>',
  target:
    '<circle cx="12" cy="12" r="8"/><circle fill="currentColor" cx="12" cy="12" r="2.6"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
  book: '<path d="M2 4q5-2 10 1 5-3 10-1v15q-6-1-10 2-4-3-10-2zM12 5v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
  pen: '<path d="m16 3 5 5M13 6l5 5M3 21l6-1L22 7q1-2-5-5L4 15zm1-6 5 5m4 1h9"/><path fill="currentColor" d="m7 12 6-6 5 5-6 6z"/>',
  chart: '<path d="M2 21h20M5 17v-5m6 5v-7m7 7V7" stroke-width="3.4"/><path d="m2 8 6-4 4 1 6-4h-3"/>',
  medal:
    '<path d="M7 15 5 23l7-3 7 3-2-8"/><circle cx="12" cy="9" r="8"/><path d="m12 5 1 3 3 1-2 2v3l-2-2-3 2 1-3-2-2 3-1z" fill="currentColor"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m11 4-8 8 8 8m-8-8h18"/>',
  next: '<path stroke-width="3.7" stroke-linejoin="miter" stroke-linecap="square" d="m3 4 7 8-7 8m10-16 7 8-7 8"/>',
  flag: '<path d="M4 22V3m0 1q4-3 9 0t8-1v11q-4 3-8 0t-9 1" fill="currentColor"/>',
  undo: '<path d="m8 4-6 6 6 6m-6-6h13q7 0 7 6t-7 6"/>',
  eraser: '<path d="m2 15 12-13 8 8-10 11H8zM7 10l8 8m-4 3h11"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  check: '<path d="m3 12 6 6L21 5" stroke-width="3"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  play: '<path fill="currentColor" d="M6 3v18l14-9z"/>',
  hint: '<path d="M9 17q0-2-2-4a7 7 0 1 1 10 0q-2 2-2 4zm1 4h4"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  wave: '<path d="M2 10v4m4-7v10m4-14v18m4-15v12m4-10v8m4-6v4"/>',
}
export const icon = (name) =>
  `<svg class="icon ${name}" viewBox="0 0 ${name === 'peak' ? 26 : 24} 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
