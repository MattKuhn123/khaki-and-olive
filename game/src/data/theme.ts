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
/** Button outline. tag, banner and shield only fit the big buttons; small ones get rounded corners. */
export type ButtonShape = 'square' | 'rounded' | 'pill' | 'cut' | 'tag' | 'banner' | 'shield' | 'stitched'
/** What sits on top of the shape: flat colour, a raised lip, a glow, an enamel emboss, or just an outline. */
export type ButtonFinish = 'flat' | 'raised' | 'glow' | 'embossed' | 'outline'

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
  /** Battlefield colours that belong to the version of the game, not to the ground (biomes.ts) or
   *  the figures (look.ts): vehicles, wrecks, tracers, map tags. */
  battle: {
    // the two sides' vehicle paint (trucks, troop trucks, planes when a power sets none)
    khaki: '#cdb47b', khakiDeep: '#8a7444', khakiLight: '#e6d39e',
    olive: '#6f7f3d', oliveDeep: '#434f26', oliveLight: '#93a35a',
    glass: '#3d4450', // your truck's windscreen
    glassOlive: '#2b2f22', // enemy troop truck's windscreen
    tyre: '#2b2a24',
    wreck: '#2b241b', // burnt-out hulls and tracks
    wreckKhaki: '#4a3c2a', wreckOlive: '#3c4224', wreckHub: '#5c4b34',
    crewKhaki: '#a08a52', crewOlive: '#4f5a30', // gun crews in pillboxes
    gunMetal: '#1f2214',
    tracerKhaki: '#ffecaa', tracerOlive: '#ffc88c', // rifle tracers
    mgKhaki: '#ffdc5a', mgOlive: '#ffaa5a', // machine-gun tracers
    heldText: '#8fa052', heldFill: '#506028', // an objective the enemy holds: its name, and its circle on the ground
    tagBack: '#1b1d16', tagText: '#dfe6c8', // labels on the map (targets, objectives)
    ghost: '#9fb7c9', // where an enemy was last seen
    mapEdge: '#141510', // beyond the map's edge
  },
  /** The hand-drawn marks on the briefing map: yours and the enemy's. */
  pencil: { khaki: '#2f5d8a', olive: '#b0362a' },
  /** Shots in flight: how strongly each streak glows (0 = a plain thin tracer, 1 = a bright energy bolt). */
  shots: { glow: 0 },
  /** The shape of the menus and panels: 'folder' (manila folders, stamps, grease pencil),
   *  'console' (glass screens, cut corners, glow) or 'parchment' (old paper, wax seals). */
  panel: 'folder' as PanelStyle,
  /** Every button in the menus and on the battle screen (src/ui/buttons.css). corner = corner size in px
   *  (also the size of cut corners and points), border = small buttons' border width in px,
   *  letters: 'asis' (as each button is designed), 'caps' (all capitals) or 'normal'. */
  buttons: { shape: 'rounded' as ButtonShape, finish: 'flat' as ButtonFinish, corner: 3, border: 1, letters: 'asis' as 'asis' | 'caps' | 'normal' },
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
