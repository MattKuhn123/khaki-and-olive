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
    zoomButtons: true,  // + and − in the corner (the only way to zoom on a phone)
    squadTags: 'full' as import('../ui/map-tags').TagStyle, // tags over your men: full (letter + words), picked (words only on the picked squad), letter, off
  },
  // Zoom: two fixed levels, Out (map icons) and In (plastic figures), stepped with + and − or one mouse-wheel notch.
  // Phone: counted from the view that fills the screen's height on a Sandbox-sized map (1).
  // Laptop: counted from the whole Sandbox-sized map on screen (1). Bigger maps keep Sandbox's soldier size at each level.
  zoom: {
    phoneOut: 0.8,
    phoneIn: 1.8,
    laptopOut: 1,
    laptopIn: 2.2,
    glide: 0.25,        // seconds a step takes
  },
  // Area select: with nobody picked, hold on the map and a circle grows; slide to paint it; let go to pick every squad it touched.
  sweep: {
    startPx: 34,        // px on screen: the circle when it first appears (after the same hold as an order)
    maxPx: 120,         // px on screen: as big as it grows
    phoneStartPx: 22,   // px: the same two on a phone, where the map is small and a big circle covers it all
    phoneMaxPx: 58,
    growSec: 0.6,       // seconds of holding to grow from start to full size (0 = full at once)
  },
  // Double-tap (double-click) a squad or its card to pick every squad of that type.
  pick: {
    doubleTapMs: 350,   // the second tap must land this soon after the first (a slower re-tap on a picked card unpicks it)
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
    compactHeight: 40,  // px, phone: height of the tag cards (R1, M1...) in the two-row slot grid (thumb target; taller costs map)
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
