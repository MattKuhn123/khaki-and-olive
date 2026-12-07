// How the game's controls are laid out: every size, toggle and order the HUD lab can change.
// Tune them in the HUD lab (/hud/) and press Send to game.
// Nothing here changes how the battle plays, only what you see around the map.

export type LabelStyle = 'none' | 'short' | 'full'

export const HUD = {
  // The strip along the top.
  top: {
    brand: false,        // laptop: the game's name and the mission line in the top-left corner
    objectiveChips: true, // who holds each objective, the wave timer
    cpChip: true,       // command points
    lostChip: false,     // specials lost
    speedButton: true,  // ½× / 1× / 2×
  },
  // The map.
  map: {
    zoomButtons: true,  // + − Fit in the corner
    squadTags: 'full' as import('../ui/map-tags').TagStyle, // tags over your men: full (letter + words), picked (words only on the picked squad), letter, off
  },
  // Radio chatter. On phones it sits in a strip under the map, on laptops in the side panel under Call in.
  radio: {
    phoneLines: 2,      // lines of chatter kept on screen (0 hides the strip; where-to-tap cues still show)
    laptopLines: 10,     // the panel box grows to fill the space; the oldest lines drop off the top if it runs out
    fontSize: 11.5,     // px, phone strip
    laptopFontSize: 13.5, // px, the side-panel log on laptops (bigger screens sit further away)
    // What matters stays readable: lines that need you (flares, armor, objectives slipping) stick on top in red;
    // squad chatter folds repeats together and is thinned out.
    pinPhone: 1,        // red lines that stick at the top of the phone strip
    pinLaptop: 2,       // ...and of the laptop log
    actHold: 10,        // seconds a red line sticks (flares and drills stay until dealt with)
    chatGap: 3,         // seconds: a new chatter line after a shorter wait than this is skipped
    chatMerge: 6,       // seconds: the same kind of chatter this soon folds into the last line ("Contact, C3, D4!")
  },
  // The squad cards.
  squads: {
    allCard: true,      // the All card that picks every squad
    pips: true,         // a dot per man (hollow when he's dead)
    activity: false,     // what the squad is doing: Moving, Pinned!...
    nameSize: 13,       // px, phone
    cardMinWidth: 62,   // px, phone: narrower cards fit more squads in one row
    compactWidth: 42,   // px, phone: when they don't fit, cards shrink to their map tag (R1) at least this wide and wrap to more rows
    compactHeight: 40,  // px, phone: height of those tag cards (thumb target; taller costs map)
    fallBack: 'end' as 'end' | 'start' | 'off', // where the fall back button sits in the row
  },
  // The call-in row: rifles and specials, then your powers.
  calls: {
    label: 'none' as LabelStyle, // words under each icon: none, short (MG) or full (MG team)
    counter: true,      // how many are left, the cooldown, the CP cost
    iconSize: 22,       // px
    buttonHeight: 50,   // px, phone
    gap: 4,             // px between buttons
    powersOwnRow: false, // phone: put the powers on a row of their own under the call-ins
  },
  // Phones: which block comes first under the map.
  phone: {
    order: ['squads', 'calls'] as ('squads' | 'calls')[],
  },
  // Laptops: the panel on the right.
  laptop: {
    panelWidth: 300,    // px
    squadColumns: 2,
    callColumns: 5,
  },
}

export type HudSettings = typeof HUD
/** A deep copy of the defaults, for the lab to change freely. */
export const hudDefaults = (): HudSettings => JSON.parse(JSON.stringify(HUD))
