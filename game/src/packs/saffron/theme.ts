// SAFFRON & VIOLET: the game's look and feel outside the battlefield: screen colours and fonts.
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
    table: '#1e140b', // page background (also the phone's status bar colour)
    panel: '#2a1c10',
    panel2: '#352414',
    line: '#5a4128', // borders and rules
    text: '#f0e2c0',
    muted: '#b59d74',
    // the two sides as screen colours (buttons, chips, squad cards)
    khaki: '#f2b13c',
    khakiDeep: '#a86a14',
    oliveDeep: '#4c2379',
    oliveText: '#c79df0',
    alert: '#d9822b',
    ink: '#2a1709', // dark writing on light buttons
    // the menus: typed paper in manila folders
    paper: '#ead8ae',
    paper2: '#f1e4c3',
    manila: '#c9a76b',
    manila2: '#b8935a',
    pencilK: '#a35a06', // grease pencil for your side
    pencilO: '#5e2a96', // grease pencil for the enemy, rubber stamps
    ink2: '#6b4a26',
    rule: '#8a6a3c',
    paperHead: '#3b1d0b', // headings and names on paper
    paperInk: '#2a1709', // writing on paper
    paperSub: '#4e3218', // second lines on paper
    paperFaint: '#8f7556', // greyed-out writing on paper (locked, not earned)
    // the desk the menu papers lie on (laptop, and the operations list on a phone)
    desk1: '#3a2414', // top of the desk
    desk2: '#22140a', // bottom of the desk
    deskText: '#e8cf95', // links and buttons on the desk
  },
  /** Battlefield colours that belong to the version of the game, not to the ground (biomes.ts) or
   *  the figures (look.ts): vehicles, wrecks, tracers, map tags. */
  battle: {
    // the two sides' vehicle paint (trucks, troop trucks, planes when a power sets none)
    khaki: '#f2a51c', khakiDeep: '#b86d10', khakiLight: '#ffd264',
    olive: '#7b3fb8', oliveDeep: '#4c2379', oliveLight: '#ab78e0',
    glass: '#6b4a26', // your truck's windscreen
    glassOlive: '#3a2a16', // enemy troop truck's windscreen
    tyre: '#3a2414',
    wreck: '#22140a', // burnt-out hulls and tracks
    wreckKhaki: '#5a3a14', wreckOlive: '#34204a', wreckHub: '#6b4a26',
    crewKhaki: '#c98a1c', crewOlive: '#6a35a0', // gun crews in pillboxes
    gunMetal: '#2a1709',
    tracerKhaki: '#e8d8b0', tracerOlive: '#d8c090', // rifle tracers
    mgKhaki: '#f0c870', mgOlive: '#e0a060', // machine-gun tracers
    heldText: '#b98ae6', heldFill: '#5a2f8a', // an objective the enemy holds: its name, and its circle on the ground
    tagBack: '#2a1709', tagText: '#f6e8c4', // labels on the map (targets, objectives)
    ghost: '#c79df0', // where an enemy was last seen
    mapEdge: '#1e140b', // beyond the map's edge
  },
  /** The hand-drawn marks on the briefing map: yours and the enemy's. */
  pencil: { khaki: '#a35a06', olive: '#5e2a96' },
  /** Shots in flight: how strongly each streak glows (0 = a plain thin tracer, 1 = a bright energy bolt). */
  shots: { glow: 0 },
  /** The shape of the menus and panels: 'folder' (manila folders, stamps, grease pencil),
   *  'console' (glass screens, cut corners, glow) or 'parchment' (old paper, wax seals). */
  panel: 'parchment' as PanelStyle,
  /** Every button in the menus and on the battle screen (src/ui/buttons.css). corner = corner size in px
   *  (also the size of cut corners and points), border = small buttons' border width in px,
   *  letters: 'asis' (as each button is designed), 'caps' (all capitals) or 'normal'. */
  buttons: { shape: 'rounded' as ButtonShape, finish: 'embossed' as ButtonFinish, corner: 3, border: 1, letters: 'asis' as 'asis' | 'caps' | 'normal' },
  /** Fonts by job. Each becomes --f-<job>. */
  fonts: {
    display: { google: 'Cinzel', weights: [600, 700, 900], fallback: 'serif' } as ThemeFont, // big stencil headings, buttons
    type: { google: 'IM Fell English', weights: [], fallback: 'Georgia,serif' } as ThemeFont, // typewritten paper
    pencil: { google: 'MedievalSharp', weights: [], fallback: 'serif' } as ThemeFont, // grease pencil notes
    body: { google: 'Alegreya Sans SC', weights: [500, 700], fallback: 'sans-serif' } as ThemeFont, // everything else
    mono: { google: 'Alegreya Sans', weights: [500, 700], fallback: '"Trebuchet MS",sans-serif' } as ThemeFont, // numbers, codes
  },
}

export type Theme = typeof THEME
