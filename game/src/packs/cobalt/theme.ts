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
    table: '#071018', // page background (also the phone's status bar colour)
    panel: '#0d1823',
    panel2: '#12212f',
    line: '#2f7da0', // borders and rules
    text: '#cdefff',
    muted: '#6f9bb0',
    // the two sides as screen colours (buttons, chips, squad cards)
    khaki: '#5cc4ff',
    khakiDeep: '#2a8fb0',
    oliveDeep: '#6b2a24',
    oliveText: '#ff8a7a',
    alert: '#ffb84a',
    ink: '#04121c', // dark writing on light buttons
    // the menus: typed paper in manila folders
    paper: '#0d1823',
    paper2: '#12212f',
    manila: '#163246',
    manila2: '#1b3b52',
    pencilK: '#4fd8ff', // grease pencil for your side
    pencilO: '#ff5b4a', // grease pencil for the enemy, rubber stamps
    ink2: '#7fb6cf',
    rule: '#2f7da0',
    paperHead: '#e6f7ff', // headings and names on paper
    paperInk: '#cdefff', // writing on paper
    paperSub: '#9fcde2', // second lines on paper
    paperFaint: '#4f7488', // greyed-out writing on paper (locked, not earned)
    // the desk the menu papers lie on (laptop, and the operations list on a phone)
    desk1: '#0c2233', // top of the desk
    desk2: '#03080d', // bottom of the desk
    deskText: '#4fd8ff', // links and buttons on the desk
  },
  /** Battlefield colours that belong to the version of the game, not to the ground (biomes.ts) or
   *  the figures (look.ts): vehicles, wrecks, tracers, map tags. */
  battle: {
    // the two sides' vehicle paint (trucks, troop trucks, planes when a power sets none)
    khaki: '#d8e4ec', khakiDeep: '#6f8494', khakiLight: '#f2f8fb',
    olive: '#7a3a34', oliveDeep: '#4a1f1c', oliveLight: '#b0574c',
    glass: '#4fd8ff', // your truck's windscreen
    glassOlive: '#ff5b4a', // enemy troop truck's windscreen
    tyre: '#1c2228',
    wreck: '#15191d', // burnt-out hulls and tracks
    wreckKhaki: '#3a4650', wreckOlive: '#4a2a26', wreckHub: '#56626c',
    crewKhaki: '#b9c7d1', crewOlive: '#7a3a34', // gun crews in pillboxes
    gunMetal: '#14181c',
    tracerKhaki: '#4fc8ff', tracerOlive: '#ff5b4a', // rifle tracers
    mgKhaki: '#5fe0ff', mgOlive: '#ff3b2e', // machine-gun tracers
    heldText: '#ff7a68', heldFill: '#7a3a34', // an objective the enemy holds: its name, and its circle on the ground
    tagBack: '#071018', tagText: '#cdefff', // labels on the map (targets, objectives)
    ghost: '#ff8a7a', // where an enemy was last seen
    mapEdge: '#03080d', // beyond the map's edge
  },
  /** The hand-drawn marks on the briefing map: yours and the enemy's. */
  pencil: { khaki: '#eaf8ff', olive: '#ff3b2e' },
  /** Shots in flight: how strongly each streak glows (0 = a plain thin tracer, 1 = a bright energy bolt). */
  shots: { glow: 1 },
  /** The shape of the menus and panels: 'folder' (manila folders, stamps, grease pencil),
   *  'console' (glass screens, cut corners, glow) or 'parchment' (old paper, wax seals). */
  panel: 'console' as PanelStyle,
  /** Every button in the menus and on the battle screen (src/ui/buttons.css). corner = corner size in px
   *  (also the size of cut corners and points), border = small buttons' border width in px,
   *  letters: 'asis' (as each button is designed), 'caps' (all capitals) or 'normal'. */
  buttons: { shape: 'cut' as ButtonShape, finish: 'glow' as ButtonFinish, corner: 4, border: 1, letters: 'caps' as 'asis' | 'caps' | 'normal' },
  /** Fonts by job. Each becomes --f-<job>. */
  fonts: {
    display: { google: 'Orbitron', weights: [500, 700, 900], fallback: 'sans-serif' } as ThemeFont, // big stencil headings, buttons
    type: { google: 'Share Tech Mono', weights: [], fallback: 'ui-monospace,monospace' } as ThemeFont, // typewritten paper
    pencil: { google: 'Share Tech Mono', weights: [], fallback: 'ui-monospace,monospace' } as ThemeFont, // grease pencil notes
    body: { google: 'Rajdhani', weights: [500, 600, 700], fallback: '"Arial Narrow",Arial,sans-serif' } as ThemeFont, // everything else
    mono: { google: 'Share Tech Mono', weights: [], fallback: 'ui-monospace,monospace' } as ThemeFont, // numbers, codes
  },
}

export type Theme = typeof THEME
