// The game's look and feel outside the battlefield: screen colours and fonts.
// Every value here becomes a CSS variable on the page (--table, --f-display...), written into
// play/index.html when the game is built (src/ui/theme-css.ts), so nothing flashes on load.
// A theme pack (src/packs/<name>/theme.ts) can replace this whole file for another version of the game.
// Not here: team colours of the figures (look.ts), ground colours (biomes.ts), title screen (title.ts).

export interface ThemeFont {
  /** the Google Fonts family name, or '' for a font every computer has */
  google: string
  /** weights to fetch; [] = the family's only weight */
  weights: number[]
  /** what to show if the font can't load (CSS font list) */
  fallback: string
}

export type PanelStyle = 'folder' | 'console' | 'parchment'

export const THEME = {
  /** Screen colours, one per CSS variable (camelCase here, --kebab-case on the page). */
  colors: {
    // the battle screen: map table, side panels and their text
    table: '#1b1d16', // page background (also the phone's status bar colour)
    panel: '#24271d',
    panel2: '#2d3125',
    line: '#41463a', // borders and rules
    text: '#ebe4cf',
    muted: '#a29c86',
    // the two sides as screen colours (buttons, chips, squad cards)
    khaki: '#cdb47b',
    khakiDeep: '#8f7a48',
    oliveDeep: '#4a5629',
    oliveText: '#b9c98a',
    alert: '#e27a3b',
    ink: '#231f12', // dark writing on light buttons
    // the menus: typed paper in manila folders
    paper: '#ece0bd',
    paper2: '#f3ecd6',
    manila: '#d9c79a',
    manila2: '#bfae82',
    pencilK: '#2f5d8a', // grease pencil for your side
    pencilO: '#b0362a', // grease pencil for the enemy, rubber stamps
    ink2: '#5a4c2e',
    rule: '#8f7a48',
    paperHead: '#231f12', // headings and names on paper
    paperInk: '#2a2418', // writing on paper
    paperSub: '#3d3420', // second lines on paper
    paperFaint: '#8a7d5c', // greyed-out writing on paper (locked, not earned)
    // the desk the menu papers lie on (laptop, and the operations list on a phone)
    desk1: '#4b3a27', // top of the desk
    desk2: '#35281b', // bottom of the desk
    deskText: '#e2cf9c', // links and buttons on the desk
  },
  /** The shape of the menus and panels: 'folder' (manila folders, stamps, grease pencil),
   *  'console' (glass screens, cut corners, glow) or 'parchment' (old paper, wax seals). */
  panel: 'folder' as PanelStyle,
  /** Fonts by job. Each becomes --f-<job>. */
  fonts: {
    display: { google: 'Saira Stencil One', weights: [], fallback: '"Arial Black",Impact,sans-serif' } as ThemeFont, // big stencil headings, buttons
    type: { google: 'Special Elite', weights: [], fallback: '"Courier New",ui-monospace,monospace' } as ThemeFont, // typewritten paper
    pencil: { google: 'Permanent Marker', weights: [], fallback: '"Comic Sans MS",cursive' } as ThemeFont, // grease pencil notes
    body: { google: 'Barlow Condensed', weights: [400, 500, 600, 700], fallback: '"Arial Narrow",Arial,sans-serif' } as ThemeFont, // everything else
    mono: { google: 'IBM Plex Mono', weights: [400, 500], fallback: 'ui-monospace,Menlo,Consolas,monospace' } as ThemeFont, // numbers, codes
  },
}

export type Theme = typeof THEME
