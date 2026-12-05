// Small line icons for the HUD buttons, drawn on a 24×24 grid. One path each, stroked in the
// button's text colour, so they follow the button's state (lit, waiting, out).
export const ICON_PATHS: Record<string, string> = {
  // call-ins
  rifles: 'M2 15l4-3h16M6 12h8M2 15v2h4l3-3M12 12v3',
  mg: 'M2 11h15v3H2zM17 12.5h5M6 14l-2 6M10 14l2 6',
  bazooka: 'M2 10h17v4H2zM19 12h3M7 14v5M2 9v6',
  tank: 'M5 19h14a2.5 2.5 0 000-5H5a2.5 2.5 0 000 5zM7 14v-3h9v3M16 12h6',
  flame: 'M12 3c3 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-7 1 2 2 3 3 3 0-3-1-5 0-7z',
  // powers
  uav: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  smoke: 'M4 15a4 4 0 014-4 5 5 0 019-1 4 4 0 013 7H6a3 3 0 01-2-2zM7 20h10',
  supply: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',
  arty: 'M12 2v6M12 16v6M2 12h6M16 12h6M12 9a3 3 0 100 6 3 3 0 000-6',
  napalm: 'M3 20h18M6 20c-2-3 0-5 1-7 1 2 2 2 2 2 0-3 1-5 3-7 0 3 3 5 3 8 1-1 1-2 1-3 2 2 3 4 2 7',
  para: 'M3 11a9 7 0 0118 0zM3 11l9 7 9-7M12 11v7M12 18v4',
  air: 'M12 2l2 7 8 4v2l-8-2-1 6 3 2v1l-4-1-4 1v-1l3-2-1-6-8 2v-2l8-4z',
  // squad orders
  aggressive: 'M5 6l6 6-6 6M12 6l6 6-6 6',
  defensive: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
  hold: 'M6 21V4h11l-2 4 2 4H6',
  fallback: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
}
/** An inline SVG for one of the icons above (an empty square if the id is unknown). */
export function icon(id: string, size = 22): string {
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[id] ?? 'M5 5h14v14H5z'}"/></svg>`
}
