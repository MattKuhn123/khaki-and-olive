// Gear drawn as shape lists: every weapon a soldier carries, and the flamethrower's fuel tanks.
// A kit's weapon style (LOOK.kits.*.gun) names one piece here, so a new game can swap in its own
// weapons (ray guns, crossbows, a halberd) without touching the drawing code.
//
// A held piece is drawn along a line from the grip (or butt) to the muzzle. Its shapes are laid out
// for a gun `len` units long: x runs along the gun (0 = grip, len = muzzle), y across it (+y is the
// side facing the ground). The game stretches x to the real length and scales y and every width
// by the kit's thickness. A point [x, y, 1] sits x units past the muzzle and [x, y, -1] x units
// from the grip, whatever the length (for blades, cones and sights that must not stretch).
// A back piece (fuel tanks) is drawn around a point on the back: x right, y down.
//
// Views: side (the long view), top (seen from above or behind, like a gun held up over the
// shoulder; falls back to side), end (muzzle pointing at us), low (end view of a man lying
// behind it; falls back to end), rear (back end towards us).
// Colours: col, deep, light, ink (the team's plastic), steel, brass, shine (a highlight, k = how
// bright), flame, or any CSS colour. line = outline width in ink (for poly with open: the stroke).
// slab = a molded bar with an outline, bar = a flat stroke, ball, box (p = top-left corner,
// r = rounded corners), poly (curve lists the points that are curve handles). lit = only while firing.

export type GearPt = [number, number] | [number, number, number]
export type GearShape = { lit?: boolean; k?: number } & (
  | { s: 'slab'; a: GearPt; b: GearPt; w: number; c?: string }
  | { s: 'bar'; a: GearPt; b: GearPt; w: number; c?: string }
  | { s: 'ball'; p: GearPt; r: number; c?: string; line?: number }
  | { s: 'box'; p: GearPt; w: number; h: number; c?: string; r?: number; line?: number }
  | { s: 'poly'; pts: GearPt[]; c?: string; line?: number; open?: boolean; curve?: number[] })
export interface GearPiece {
  name: string // shown in the unit lab's weapon menu
  fits: string // which soldier's menu offers it (rifle, mg, bazooka, flame, engineer)
  on: 'hands' | 'back' | 'muzzle' // held, worn on the back (flamer tanks), or fixed to the muzzle (bayonet)
  len: number
  mid?: boolean // the kit's length setting stretches it about its middle, not from the grip
  noFlip?: boolean // keep +y on the same side of the line whichever way it points
  bipod?: boolean // a machine gun that rests on a bipod
  belt?: boolean // an ammo belt hangs from it (drawn in the back view)
  side: GearShape[]
  top?: GearShape[]
  end?: GearShape[]
  low?: GearShape[] // the end view when lying down behind it (falls back to end)
  rear?: GearShape[]
}

export const GEAR: Record<string, GearPiece> = {
  rifle: {
    name: 'Bolt rifle (WWII)', fits: 'rifle', on: 'hands', len: 14,
    side: [
      { s: 'slab', a: [0, 0], b: [14, 0], w: 1.4 },
      { s: 'slab', a: [0, 0], b: [3.08, 0], w: 2.4 },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [14, 0], w: 1.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.7, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.8, c: '#111' },
    ],
  },
  musket: {
    name: 'Musket (Napoleonic)', fits: 'rifle', on: 'hands', len: 14,
    side: [
      { s: 'slab', a: [0, 0], b: [14, 0], w: 1.1 },
      { s: 'slab', a: [0, 0], b: [2.8, 0], w: 2.2 },
      { s: 'poly', pts: [[7.7, -0.8], [7.7, 0.8]], c: 'ink', line: 0.5, open: true },
      { s: 'poly', pts: [[11.2, -0.8], [11.2, 0.8]], c: 'ink', line: 0.5, open: true },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [14, 0], w: 1.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.7, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.8, c: '#111' },
    ],
  },
  assault: {
    name: 'Assault rifle (Vietnam)', fits: 'rifle', on: 'hands', len: 14,
    side: [
      { s: 'slab', a: [5.6, 0], b: [6.02, 2.6], w: 1.2 },
      { s: 'slab', a: [0, 0], b: [14, 0], w: 1.4 },
      { s: 'slab', a: [0, 0], b: [2.52, 0], w: 2.2 },
      { s: 'slab', a: [4.2, -1.1], b: [6.44, -1.1], w: 0.8 },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [14, 0], w: 1.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.7, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.8, c: '#111' },
    ],
  },
  carbine: {
    name: 'Carbine with optic (modern)', fits: 'rifle', on: 'hands', len: 14,
    side: [
      { s: 'slab', a: [4.76, 0.4], b: [5.88, 2.8], w: 1.3 },
      { s: 'slab', a: [3.64, 0.3], b: [3.22, 2], w: 1 },
      { s: 'slab', a: [9.52, 0.5], b: [9.52, 1.7], w: 0.9 },
      { s: 'slab', a: [2.8, 0], b: [14, 0], w: 0.9 },
      { s: 'slab', a: [2.8, 0], b: [10.92, 0], w: 1.9 },
      { s: 'slab', a: [0, 0.5], b: [2.8, 0], w: 2 },
      { s: 'bar', a: [5.04, -1.5], b: [7, -1.5], w: 1.3 },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [14, 0], w: 1.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.7, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.8, c: '#111' },
    ],
  },
  bayonet: {
    name: 'Bayonet', fits: 'rifle', on: 'muzzle', len: 3.4,
    side: [
      { s: 'slab', a: [0, 0, 1], b: [3.4, 0, 1], w: 0.7, c: 'light' },
    ],
  },
  heavy: {
    name: 'Heavy, water-cooled (WWII)', fits: 'mg', on: 'hands', len: 15, bipod: true, belt: true,
    side: [
      { s: 'bar', a: [0, 0], b: [4.5, 0], w: 4.6 },
      { s: 'bar', a: [4.5, 0], b: [12.75, 0], w: 3.6 },
      { s: 'ball', p: [5.7, 0], r: 0.55, c: 'light' },
      { s: 'ball', p: [7.65, 0], r: 0.55, c: 'light' },
      { s: 'ball', p: [9.6, 0], r: 0.55, c: 'light' },
      { s: 'ball', p: [11.55, 0], r: 0.55, c: 'light' },
      { s: 'bar', a: [12.75, 0], b: [15, 0], w: 1.6 },
      { s: 'box', p: [-0.8, -1.6, 1], w: 1.6, h: 3.2, c: 'ink' },
      { s: 'box', p: [0.1, 1.9, -1], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [0.4, 2, -1], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-1.1, 3.3, -1], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-0.8, 3.4, -1], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-2.5, 4.5, -1], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-2.2, 4.6, -1], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-3.9, 5.3, -1], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-3.6, 5.4, -1], w: 1.2, h: 0.9, c: 'brass' },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [15, 0], w: 3.8 },
      { s: 'ball', p: [4.79, -0.01], r: 0.5, c: 'light' },
      { s: 'ball', p: [7.81, 0.02], r: 0.5, c: 'light' },
      { s: 'ball', p: [10.83, 0.06], r: 0.5, c: 'light' },
    ],
    low: [
      { s: 'bar', a: [0, -2], b: [0, 1], w: 2.8 },
      { s: 'ball', p: [0, 1], r: 1.2, c: '#111' },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 3.6, c: 'ink' },
      { s: 'ball', p: [2.5, 0], r: 0.5, c: 'light' },
      { s: 'ball', p: [1.25, 2.17], r: 0.5, c: 'light' },
      { s: 'ball', p: [-1.25, 2.17], r: 0.5, c: 'light' },
      { s: 'ball', p: [-2.5, 0], r: 0.5, c: 'light' },
      { s: 'ball', p: [-1.25, -2.17], r: 0.5, c: 'light' },
      { s: 'ball', p: [1.25, -2.17], r: 0.5, c: 'light' },
      { s: 'ball', p: [0, 0], r: 1.3, c: '#111' },
      { s: 'box', p: [-4.1, 1.3], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-3.8, 1.4], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-5.1, 2.7], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-4.8, 2.8], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-5.7, 4.3], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-5.4, 4.4], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-5.9, 5.9], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-5.6, 6], w: 1.2, h: 0.9, c: 'brass' },
    ],
  },
  light: {
    name: 'Light, belt-fed (Vietnam)', fits: 'mg', on: 'hands', len: 15, bipod: true, belt: true,
    side: [
      { s: 'bar', a: [-1.2, 0.6], b: [5.25, 0], w: 3.2 },
      { s: 'box', p: [1.8, 1], w: 1.8, h: 2.6, c: 'ink' },
      { s: 'bar', a: [5.25, 0], b: [15, 0], w: 1.3 },
      { s: 'box', p: [-0.6, -1.1, 1], w: 1.2, h: 2.2, c: 'ink' },
      { s: 'box', p: [0.1, 1.9, -1], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [0.4, 2, -1], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-1.1, 3.3, -1], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-0.8, 3.4, -1], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-2.5, 4.5, -1], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-2.2, 4.6, -1], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-3.9, 5.3, -1], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-3.6, 5.4, -1], w: 1.2, h: 0.9, c: 'brass' },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [15, 0], w: 2.2 },
    ],
    low: [
      { s: 'bar', a: [0, -2], b: [0, 1], w: 2.8 },
      { s: 'ball', p: [0, 1], r: 1.2, c: '#111' },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.7, c: 'ink' },
      { s: 'ball', p: [0, 0], r: 0.8, c: '#111' },
      { s: 'box', p: [-4.1, 1.3], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-3.8, 1.4], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-5.1, 2.7], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-4.8, 2.8], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-5.7, 4.3], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-5.4, 4.4], w: 1.2, h: 0.9, c: 'brass' },
      { s: 'box', p: [-5.9, 5.9], w: 1.8, h: 1.2, c: '#5a4512' },
      { s: 'box', p: [-5.6, 6], w: 1.2, h: 0.9, c: 'brass' },
    ],
  },
  lmg: {
    name: 'Light machine gun with optic (modern)', fits: 'mg', on: 'hands', len: 15, bipod: true,
    side: [
      { s: 'bar', a: [-1.2, 0.5], b: [2.1, 0], w: 2.4 },
      { s: 'bar', a: [2.1, 0], b: [6.9, 0], w: 3.4 },
      { s: 'bar', a: [3.3, -2.6], b: [5.4, -2.6], w: 1.3 },
      { s: 'box', p: [2.6, 1.4], w: 3.2, h: 3.2, c: 'deep', r: 0.8, line: 0.6 },
      { s: 'bar', a: [6.9, 0], b: [10.5, 0], w: 2.1 },
      { s: 'poly', pts: [[7.8, -0.8], [7.8, 0.8]], c: 'deep', line: 0.4, open: true },
      { s: 'poly', pts: [[8.7, -0.8], [8.7, 0.8]], c: 'deep', line: 0.4, open: true },
      { s: 'poly', pts: [[9.6, -0.8], [9.6, 0.8]], c: 'deep', line: 0.4, open: true },
      { s: 'bar', a: [10.5, 0], b: [15, 0], w: 1 },
      { s: 'box', p: [-0.6, -0.9, 1], w: 1.2, h: 1.8, c: 'ink' },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [15, 0], w: 2.8 },
      { s: 'ball', p: [4.79, -0.01], r: 0.5, c: 'light' },
      { s: 'ball', p: [7.81, 0.02], r: 0.5, c: 'light' },
      { s: 'ball', p: [10.83, 0.06], r: 0.5, c: 'light' },
    ],
    low: [
      { s: 'bar', a: [0, -2], b: [0, 1], w: 2.8 },
      { s: 'ball', p: [0, 1], r: 1.2, c: '#111' },
    ],
    end: [
      { s: 'box', p: [-1.1, -4.2], w: 2.2, h: 1.6, c: 'ink' },
      { s: 'ball', p: [0, 0], r: 1.9, c: 'ink' },
      { s: 'ball', p: [0, 0], r: 0.7, c: '#111' },
      { s: 'box', p: [-4.2, 0.8], w: 3, h: 3, c: 'deep', r: 0.8, line: 0.6 },
    ],
  },
  tube: {
    name: 'Bazooka tube', fits: 'bazooka', on: 'hands', len: 16, mid: true, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [16, 0], w: 3.8 },
      { s: 'ball', p: [0, 0, 1], r: 1.1, c: '#111' },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [16, 0], w: 3.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 2.8, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.5, c: '#111' },
    ],
    rear: [
      { s: 'ball', p: [0, 0], r: 3.3, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.9, c: '#111' },
    ],
  },
  flared: {
    name: 'Tube with blast cone', fits: 'bazooka', on: 'hands', len: 16, mid: true, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [16, 0], w: 3.8 },
      { s: 'poly', pts: [[1.6, -1.9, -1], [-1.4, -3.23, -1], [-1.4, 3.23, -1], [1.6, 1.9, -1]], c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0, 1], r: 1.1, c: '#111' },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [16, 0], w: 3.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 2.8, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.5, c: '#111' },
    ],
    rear: [
      { s: 'ball', p: [0, 0], r: 4.2, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.9, c: '#111' },
    ],
  },
  rocket: {
    name: 'Rocket launcher with warhead', fits: 'bazooka', on: 'hands', len: 16, mid: true, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [16, 0], w: 3.8 },
      { s: 'poly', pts: [[0, -1.33, 1], [1.6, -2.36, 1], [4.6, 0, 1], [1.6, 2.36, 1], [0, 1.33, 1]], c: 'deep', line: 0.7 },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [16, 0], w: 3.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 3.2, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1, c: 'ink' },
    ],
    rear: [
      { s: 'ball', p: [0, 0], r: 3.3, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.9, c: '#111' },
    ],
  },
  atgm: {
    name: 'Guided missile launcher (modern)', fits: 'bazooka', on: 'hands', len: 16, mid: true, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [16, 0], w: 4.4 },
      { s: 'slab', a: [0.16, 0], b: [1.12, 0], w: 5.28 },
      { s: 'slab', a: [14.88, 0], b: [15.84, 0], w: 5.28 },
      { s: 'slab', a: [6.08, -3.08], b: [9.92, -3.08], w: 2.8 },
      { s: 'ball', p: [10.24, -3.08], r: 0.8, c: 'ink' },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [16, 0], w: 3.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 3.6, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 2.6, c: 'col', line: 0.5 },
      { s: 'box', p: [2.2, -1.6], w: 3, h: 3, c: 'deep', r: 0.5, line: 0.6 },
      { s: 'ball', p: [3.7, -0.1], r: 0.7, c: 'ink' },
    ],
    rear: [
      { s: 'ball', p: [0, 0], r: 3.8, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.9, c: '#111' },
    ],
  },
  disposable: {
    name: 'Disposable launcher (modern)', fits: 'bazooka', on: 'hands', len: 16, mid: true, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [16, 0], w: 2.8 },
      { s: 'poly', pts: [[4.8, -1.4], [4.8, 1.4]], c: 'ink', line: 0.45, open: true },
      { s: 'poly', pts: [[7.2, -1.4], [7.2, 1.4]], c: 'ink', line: 0.45, open: true },
      { s: 'poly', pts: [[9.6, -1.4], [9.6, 1.4]], c: 'ink', line: 0.45, open: true },
      { s: 'bar', a: [8.8, -1.4], b: [8.8, -2.8], w: 0.7 },
      { s: 'poly', pts: [[1, -1.4, -1], [-1, -2.1, -1], [-1, 2.1, -1], [1, 1.4, -1]], c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0, 1], r: 0.9, c: '#111' },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [16, 0], w: 3.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 2.2, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.4, c: '#111' },
    ],
    rear: [
      { s: 'ball', p: [0, 0], r: 2.6, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.9, c: '#111' },
    ],
  },
  wand: {
    name: 'Flamethrower wand', fits: 'flame', on: 'hands', len: 11,
    side: [
      { s: 'bar', a: [0, 0], b: [11, 0], w: 1.5 },
      { s: 'ball', p: [3.3, 0], r: 0.9, c: 'deep', line: 0.5 },
      { s: 'ball', p: [11, 0], r: 0.9, c: 'ink' },
      { s: 'ball', p: [0.6, 0, 1], r: 1.2, c: 'flame', lit: true },
    ],
    top: [
      { s: 'bar', a: [0, 0], b: [11, 0], w: 1.6 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.6, c: 'deep', line: 0.6 },
      { s: 'ball', p: [0, 0], r: 0.8, c: '#111' },
      { s: 'ball', p: [0, 0], r: 1.5, c: 'flame', lit: true },
    ],
  },
  twin: {
    name: 'Twin tanks', fits: 'flame', on: 'back', len: 0,
    side: [
      { s: 'box', p: [-2.6, -6.2], w: 3.4, h: 7, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [-2, -5.4], w: 0.8, h: 5.4, c: 'shine', k: 1.4 },
    ],
    end: [
      { s: 'box', p: [-4.6, -5.6], w: 1.6, h: 5, c: 'steel' },
      { s: 'box', p: [3, -5.6], w: 1.6, h: 5, c: 'steel' },
    ],
    rear: [
      { s: 'box', p: [-3.6, -7], w: 3.4, h: 7.6, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [0.2, -7], w: 3.4, h: 7.6, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [-3, -6.2], w: 0.7, h: 5.6, c: 'shine', k: 1.4 },
    ],
  },
  single: {
    name: 'One big tank', fits: 'flame', on: 'back', len: 0,
    side: [
      { s: 'box', p: [-3.6, -6.2], w: 4.4, h: 7, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [-3, -5.4], w: 0.8, h: 5.4, c: 'shine', k: 1.4 },
    ],
    end: [],
    rear: [
      { s: 'box', p: [-2.6, -7], w: 5.2, h: 7.6, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [-2, -6.2], w: 0.7, h: 5.6, c: 'shine', k: 1.4 },
    ],
  },
  triple: {
    name: 'Three tanks', fits: 'flame', on: 'back', len: 0,
    side: [
      { s: 'box', p: [-2.6, -6.2], w: 3.4, h: 7, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [-2, -5.4], w: 0.8, h: 5.4, c: 'shine', k: 1.4 },
    ],
    end: [
      { s: 'box', p: [-4.6, -5.6], w: 1.6, h: 5, c: 'steel' },
      { s: 'box', p: [3, -5.6], w: 1.6, h: 5, c: 'steel' },
    ],
    rear: [
      { s: 'box', p: [-3.85, -7], w: 2.5, h: 7.6, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [-1.25, -7], w: 2.5, h: 7.6, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [1.35, -7], w: 2.5, h: 7.6, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [-3.25, -6.2], w: 0.7, h: 5.6, c: 'shine', k: 1.4 },
    ],
  },
  modern: {
    name: 'Framed tank with gauge (modern)', fits: 'flame', on: 'back', len: 0,
    side: [
      { s: 'slab', a: [0.6, 1.2], b: [0.6, -7.4], w: 1 },
      { s: 'ball', p: [-1.1, -7], r: 1, c: 'light', line: 0.5 },
      { s: 'box', p: [-3, -6.2], w: 3.8, h: 7, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [-2.4, -5.4], w: 0.8, h: 5.4, c: 'shine', k: 1.4 },
    ],
    end: [],
    rear: [
      { s: 'box', p: [-2.2, -7], w: 4.4, h: 7.6, c: 'steel', r: 1.6, line: 0.7 },
      { s: 'box', p: [-1.6, -6.2], w: 0.7, h: 5.6, c: 'shine', k: 1.4 },
      { s: 'slab', a: [-2.9, 0.8], b: [-2.9, -7.6], w: 0.9 },
      { s: 'slab', a: [2.9, 0.8], b: [2.9, -7.6], w: 0.9 },
      { s: 'slab', a: [-2.9, -3], b: [2.9, -3], w: 0.8 },
      { s: 'ball', p: [1.2, -7.4], r: 1, c: 'light', line: 0.5 },
      { s: 'bar', a: [1.2, -7.4], b: [1.6, -7.9], w: 0.3 },
    ],
  },
  shovel: {
    name: 'Entrenching shovel', fits: 'engineer', on: 'hands', len: 12, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [12, 0], w: 1 },
      { s: 'poly', pts: [[0, -1.3, -1], [-1.6, 0, -1], [0, 1.3, -1]], c: 'ink', line: 0.7, open: true },
      { s: 'poly', pts: [[0, -2, 1], [0, 2, 1], [3.45, 1.6, 1], [4.6, 0, 1], [3.45, -1.6, 1]], c: 'col', line: 0.6 },
      { s: 'poly', pts: [[0.8, -1, 1], [2.76, -0.8, 1]], c: 'shine', line: 0.6, open: true, k: 0.9 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.7, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.8, c: '#111' },
    ],
  },
  spade: {
    name: 'Long spade', fits: 'engineer', on: 'hands', len: 12, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [12, 0], w: 1 },
      { s: 'poly', pts: [[0, -2.3, 1], [0, 2.3, 1], [4.2, 2.3, 1], [4.2, -2.3, 1]], c: 'col', line: 0.6 },
      { s: 'poly', pts: [[0.8, -1.15, 1], [2.52, -0.92, 1]], c: 'shine', line: 0.6, open: true, k: 0.9 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.7, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.8, c: '#111' },
    ],
  },
  pick: {
    name: 'Pickaxe', fits: 'engineer', on: 'hands', len: 12, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [12, 0], w: 1 },
      { s: 'poly', pts: [[-1.6, -5, 1], [1.4, 0, 1], [-1.6, 5, 1], [0, 3, 1], [-0.4, 0, 1], [0, -3, 1]], c: 'deep', line: 0.6, curve: [1, 4] },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.7, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.8, c: '#111' },
    ],
  },
}

// the piece each kind of soldier holds when its kit names none
export const GEAR_DEFAULT: Record<string, string> = { rifle: 'rifle', mg: 'heavy', bazooka: 'tube', flame: 'wand', engineer: 'shovel', tanks: 'twin' }
