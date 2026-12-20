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
// r = rounded corners), ell (an ellipse; a0..a1 in degrees for part of one, close joins the ends,
// open draws only the curve), poly (curve lists the points that are curve handles, cubic the
// first of two handles). lit = only while firing.

export type GearPt = [number, number] | [number, number, number]
export type GearShape = { lit?: boolean; k?: number; name?: string; o?: number } & (
  | { s: 'slab'; a: GearPt; b: GearPt; w: number; c?: string }
  | { s: 'bar'; a: GearPt; b: GearPt; w: number; c?: string }
  | { s: 'ball'; p: GearPt; r: number; c?: string; line?: number }
  | { s: 'box'; p: GearPt; w: number; h: number; c?: string; r?: number; line?: number }
  | { s: 'ell'; p: GearPt; rx: number; ry: number; c?: string; line?: number; rot?: number; a0?: number; a1?: number; close?: boolean; open?: boolean }
  | { s: 'poly'; pts: GearPt[]; c?: string; line?: number; open?: boolean; curve?: number[]; cubic?: number[] })
export interface GearPiece {
  name: string // shown in the unit lab's weapon menu
  fits: string // which menu offers it: a soldier's weapons (rifle, mg, bazooka, flame, engineer), hat, pack or worn
  on: 'hands' | 'back' | 'muzzle' | 'head' | 'pack' | 'body' // held, worn on the back (flamer tanks), fixed to the muzzle (bayonet), hat, pack, worn kit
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
  front?: GearShape[] // hats, packs and worn kit
  back?: GearShape[]
  kneel?: GearShape[]
  torso?: GearShape[]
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

// Hats, drawn round the centre of the head: side (facing +x), front and back views.
export const HATS: Record<string, GearPiece> = {
  pot: {
    name: 'Steel pot (WWII)', fits: 'hat', on: 'head', len: 0,
    side: [
      { s: 'ell', p: [-0.2, -0.5], rx: 3.6, ry: 3.1, c: 'col', a0: 180, a1: 360, close: true, line: 0.7 },
      { s: 'slab', a: [-4.1, -0.4], b: [3.9, -0.6], w: 0.9, c: 'col' },
      { s: 'ell', p: [-0.2, -0.6], rx: 2.4, ry: 2, c: 'shine', a0: 207, a1: 270, open: true, line: 0.8 },
    ],
    front: [
      { s: 'ell', p: [0, -0.7], rx: 3.9, ry: 2.9, c: 'col', a0: 180, a1: 360, close: true, line: 0.7 },
      { s: 'slab', a: [-4.3, -0.6], b: [4.3, -0.6], w: 0.9, c: 'col' },
      { s: 'ell', p: [0, -0.8], rx: 2.6, ry: 2, c: 'shine', a0: 207, a1: 270, open: true, line: 0.8 },
    ],
    back: [
      { s: 'ell', p: [0, -0.3], rx: 3.9, ry: 3.3, c: 'col', line: 0.7 },
      { s: 'slab', a: [-4.1, 1.2], b: [4.1, 1.2], w: 0.9, c: 'col' },
      { s: 'ell', p: [0, -0.5], rx: 2.6, ry: 2.2, c: 'shine', a0: 207, a1: 270, open: true, line: 0.8 },
    ],
  },
  brodie: {
    name: 'Dish helmet (WWII)', fits: 'hat', on: 'head', len: 0,
    side: [
      { s: 'ell', p: [-0.2, -0.9], rx: 2.6, ry: 2.3, c: 'col', a0: 180, a1: 360, close: true, line: 0.7 },
      { s: 'slab', a: [-5.2, -0.8], b: [4.9, -1.1], w: 0.8, c: 'col' },
      { s: 'ell', p: [-0.2, -1], rx: 1.7, ry: 1.5, c: 'shine', a0: 207, a1: 270, open: true, line: 0.7 },
    ],
    front: [
      { s: 'ell', p: [0, -1.2], rx: 2.8, ry: 2.3, c: 'col', a0: 180, a1: 360, close: true, line: 0.7 },
      { s: 'slab', a: [-5.6, -1.1], b: [5.6, -1.1], w: 0.9, c: 'col' },
    ],
    back: [
      { s: 'ball', p: [0, 0.2], r: 2.5, c: 'col', line: 0.7 },
      { s: 'ell', p: [0, -1], rx: 2.8, ry: 2.3, c: 'col', a0: 180, a1: 360, close: true, line: 0.7 },
      { s: 'slab', a: [-5.6, -0.8], b: [5.6, -0.8], w: 0.9, c: 'col' },
    ],
  },
  boonie: {
    name: 'Boonie hat (Vietnam)', fits: 'hat', on: 'head', len: 0,
    side: [
      { s: 'box', p: [-2.4, -4], w: 4.7, h: 3.4, c: 'col', r: 1.3, line: 0.7 },
      { s: 'box', p: [-2.35, -1.6], w: 4.6, h: 0.8, c: 'deep' },
      { s: 'poly', pts: [[-3.7, -0.1], [0, -1.7], [3.7, -0.1], [3.5, 0.5], [0, -1], [-3.5, 0.5]], c: 'col', line: 0.7, curve: [1, 4] },
    ],
    front: [
      { s: 'ell', p: [0, -0.9], rx: 4, ry: 0.95, c: 'col', line: 0.7 },
      { s: 'box', p: [-2.6, -4.4], w: 5.2, h: 3.4, c: 'col', r: 1.3, line: 0.7 },
      { s: 'box', p: [-2.55, -2], w: 5.1, h: 0.8, c: 'deep' },
    ],
    back: [
      { s: 'ball', p: [0, 0.2], r: 2.5, c: 'col', line: 0.7 },
      { s: 'ell', p: [0, -0.7], rx: 4, ry: 1, c: 'col', line: 0.7 },
      { s: 'box', p: [-2.6, -4.2], w: 5.2, h: 3.4, c: 'col', r: 1.3, line: 0.7 },
      { s: 'box', p: [-2.55, -1.8], w: 5.1, h: 0.8, c: 'deep' },
    ],
  },
  shako: {
    name: 'Shako (Napoleonic)', fits: 'hat', on: 'head', len: 0,
    side: [
      { s: 'poly', pts: [[-2.2, -0.6], [2.2, -0.6], [2.7, -7.2], [-2.7, -7.2]], c: 'col', line: 0.7 },
      { s: 'poly', pts: [[-2.6, -6.2], [2.6, -6.2]], c: 'ink', line: 0.7, open: true },
      { s: 'slab', a: [1.4, -0.7], b: [4.2, 0.3], w: 0.8, c: 'deep' },
      { s: 'ell', p: [0.9, -8.5], rx: 1, ry: 1.5, c: 'light', line: 0.5 },
      { s: 'poly', pts: [[-1.4, -1.4], [-1.7, -5.6]], c: 'shine', line: 0.7, open: true },
    ],
    front: [
      { s: 'poly', pts: [[-2.5, -0.9], [2.5, -0.9], [3.1, -7.6], [-3.1, -7.6]], c: 'col', line: 0.7 },
      { s: 'poly', pts: [[-3, -6.6], [3, -6.6]], c: 'ink', line: 0.7, open: true },
      { s: 'poly', pts: [[0, -5.2], [1.1, -3.8], [0, -2.4], [-1.1, -3.8]], c: 'light', line: 0.7 },
      { s: 'ell', p: [0, -0.9], rx: 2.9, ry: 0.9, c: 'deep', a0: 0, a1: 180, line: 0.7 },
      { s: 'ell', p: [0, -8.9], rx: 1.1, ry: 1.5, c: 'light', line: 0.5 },
    ],
    back: [
      { s: 'ball', p: [0, 0.2], r: 2.5, c: 'col', line: 0.7 },
      { s: 'poly', pts: [[-2.5, -0.7], [2.5, -0.7], [3.1, -7.4], [-3.1, -7.4]], c: 'col', line: 0.7 },
      { s: 'poly', pts: [[-3, -6.4], [3, -6.4]], c: 'ink', line: 0.7, open: true },
      { s: 'ell', p: [0, -8.7], rx: 1.1, ry: 1.5, c: 'light', line: 0.5 },
    ],
  },
  bicorne: {
    name: 'Bicorne (Napoleonic)', fits: 'hat', on: 'head', len: 0,
    side: [
      { s: 'ell', p: [-0.1, -0.5], rx: 2.5, ry: 5.6, c: 'col', a0: 180, a1: 360, close: true, line: 0.7 },
      { s: 'ball', p: [1, -3.4], r: 0.75, c: 'light', line: 0.4 },
    ],
    front: [
      { s: 'poly', pts: [[-7.6, -1.3], [-5.9, -2], [-4.9, -3.9], [-3.6, -5.6], [3.6, -5.6], [4.9, -3.9], [5.9, -2], [7.6, -1.3], [3.8, -0.5], [0, -0.5], [-3.8, -0.5], [-7.6, -1.3]], c: 'col', line: 0.7, curve: [1, 6, 8, 10], cubic: [3] },
      { s: 'poly', pts: [[-6.2, -1.45], [-3.1, -1.05], [0, -1.05], [3.1, -1.05], [6.2, -1.45]], c: 'deep', line: 0.8, open: true, curve: [1, 3] },
      { s: 'poly', pts: [[-6.7, -1.75], [-5.4, -2.4], [-4.5, -3.8], [-3.3, -4.95], [3.3, -4.95], [4.5, -3.8], [5.4, -2.4], [6.7, -1.75]], c: 'light', line: 0.45, open: true, curve: [1, 6], cubic: [3] },
      { s: 'ball', p: [3.5, -3.2], r: 1.05, c: 'deep', line: 0.45 },
      { s: 'ball', p: [3.5, -3.2], r: 0.4, c: 'light' },
      { s: 'poly', pts: [[-1.4, -4.6], [-3.2, -4.4], [-4.2, -3.4]], c: 'shine', line: 0.7, open: true, curve: [1] },
    ],
    back: [
      { s: 'ball', p: [0, 0.2], r: 2.5, c: 'col', line: 0.7 },
      { s: 'poly', pts: [[-7.6, -1.3], [-5.9, -2], [-4.9, -3.9], [-3.6, -5.6], [3.6, -5.6], [4.9, -3.9], [5.9, -2], [7.6, -1.3], [3.8, -0.5], [0, -0.5], [-3.8, -0.5], [-7.6, -1.3]], c: 'col', line: 0.7, curve: [1, 6, 8, 10], cubic: [3] },
      { s: 'poly', pts: [[-6.2, -1.45], [-3.1, -1.05], [0, -1.05], [3.1, -1.05], [6.2, -1.45]], c: 'deep', line: 0.8, open: true, curve: [1, 3] },
      { s: 'poly', pts: [[-6.7, -1.75], [-5.4, -2.4], [-4.5, -3.8], [-3.3, -4.95], [3.3, -4.95], [4.5, -3.8], [5.4, -2.4], [6.7, -1.75]], c: 'light', line: 0.45, open: true, curve: [1, 6], cubic: [3] },
      { s: 'poly', pts: [[-1.4, -4.6], [-3.2, -4.4], [-4.2, -3.4]], c: 'shine', line: 0.7, open: true, curve: [1] },
    ],
  },
  ballistic: {
    name: 'Ballistic helmet with night-vision mount (modern)', fits: 'hat', on: 'head', len: 0,
    side: [
      { s: 'poly', pts: [[-3.3, 0.6], [-3.3, -0.6], [-3.3, -2.31], [-1.82, -3.7], [0, -3.7], [1.82, -3.7], [3.3, -2.31], [3.3, -0.6], [3.1, -0.3], [1.3, -0.5], [0.5, -1.3], [-1.5, -1.3], [-2.3, 0.6]], c: 'col', line: 0.7, cubic: [2, 5] },
      { s: 'slab', a: [-1.6, -2], b: [1.7, -2], w: 0.7, c: 'deep' },
      { s: 'box', p: [-4.3, -2.6], w: 1.2, h: 2, c: 'deep', r: 0.3, line: 0.7 },
      { s: 'box', p: [2.1, -3.3], w: 1.6, h: 1.4, c: 'deep', r: 0.3, line: 0.7 },
      { s: 'slab', a: [3.2, -3], b: [4.6, -5], w: 1.4, c: 'deep' },
      { s: 'ball', p: [4.6, -5], r: 0.45, c: 'ink' },
      { s: 'ell', p: [-0.2, -0.8], rx: 2.2, ry: 2, c: 'shine', a0: 207, a1: 270, open: true, line: 0.8 },
    ],
    front: [
      { s: 'poly', pts: [[-3.6, -0.6], [-3.6, -2.31], [-1.99, -3.7], [0, -3.7], [1.99, -3.7], [3.6, -2.31], [3.6, -0.6], [3.4, 0.4], [2.5, -0.2], [-2.5, -0.2], [-3.4, 0.4]], c: 'col', line: 0.7, cubic: [1, 4] },
      { s: 'slab', a: [-3.4, -2.4], b: [-3.4, -0.6], w: 0.7, c: 'deep' },
      { s: 'slab', a: [3.4, -2.4], b: [3.4, -0.6], w: 0.7, c: 'deep' },
      { s: 'box', p: [-1, -3.1], w: 2, h: 1.3, c: 'deep', r: 0.3, line: 0.7 },
      { s: 'ball', p: [-1, -4.3], r: 0.85, c: 'deep', line: 0.5 },
      { s: 'ball', p: [1, -4.3], r: 0.85, c: 'deep', line: 0.5 },
      { s: 'ball', p: [-1, -4.3], r: 0.35, c: 'ink' },
      { s: 'ball', p: [1, -4.3], r: 0.35, c: 'ink' },
      { s: 'ell', p: [0, -0.8], rx: 2.4, ry: 2, c: 'shine', a0: 207, a1: 270, open: true, line: 0.8 },
    ],
    back: [
      { s: 'ball', p: [0, 0.2], r: 2.5, c: 'col', line: 0.7 },
      { s: 'poly', pts: [[-3.6, -0.6], [-3.6, -2.31], [-1.99, -3.7], [0, -3.7], [1.99, -3.7], [3.6, -2.31], [3.6, -0.6], [3.4, 0.4], [2.5, -0.2], [-2.5, -0.2], [-3.4, 0.4]], c: 'col', line: 0.7, cubic: [1, 4] },
      { s: 'slab', a: [-3.4, -2.4], b: [-3.4, -0.6], w: 0.7, c: 'deep' },
      { s: 'slab', a: [3.4, -2.4], b: [3.4, -0.6], w: 0.7, c: 'deep' },
      { s: 'box', p: [-1.3, -1.9], w: 2.6, h: 1.6, c: 'deep', r: 0.3, line: 0.7 },
      { s: 'ell', p: [0, -0.8], rx: 2.4, ry: 2, c: 'shine', a0: 207, a1: 270, open: true, line: 0.8 },
    ],
  },
  cap: {
    name: 'Patrol cap (modern)', fits: 'hat', on: 'head', len: 0,
    side: [
      { s: 'poly', pts: [[-2.5, -0.4], [-2.5, -2.2], [-0.4, -3.9], [2.1, -2.6], [2.5, -0.6]], c: 'col', line: 0.7, curve: [2] },
      { s: 'slab', a: [1.4, -0.8], b: [4.6, -0.4], w: 0.8, c: 'col' },
      { s: 'poly', pts: [[-0.3, -3.2], [-0.1, -0.6]], c: 'deep', line: 0.5, open: true },
    ],
    front: [
      { s: 'poly', pts: [[-2.7, -0.6], [-2.6, -2.2], [0, -4], [2.6, -2.2], [2.7, -0.6]], c: 'col', line: 0.7, curve: [2] },
      { s: 'poly', pts: [[-2.7, -0.8], [2.7, -0.8], [2.2, 0.3], [-2.2, 0.3]], c: 'col', line: 0.7 },
    ],
    back: [
      { s: 'ball', p: [0, 0.2], r: 2.5, c: 'col', line: 0.7 },
      { s: 'poly', pts: [[-2.7, -0.6], [-2.6, -2.2], [0, -4], [2.6, -2.2], [2.7, -0.6]], c: 'col', line: 0.7, curve: [2] },
      { s: 'box', p: [-0.9, -1.4], w: 1.8, h: 0.7, c: 'deep' },
    ],
  },
}

// Packs: the back view sits on the standing back (y = 0 at the feet; moved down for a kneeling man), kneel is
// the back view when kneeling (falls back to back), side sits on the hip, facing +x.
export const PACKS: Record<string, GearPiece> = {
  none: {
    name: 'None', fits: 'pack', on: 'pack', len: 0,
    side: [],
    back: [],
  },
  field: {
    name: 'Haversack', fits: 'pack', on: 'pack', len: 0,
    side: [],
    back: [
      { s: 'box', p: [-2.8, -17], w: 5.6, h: 5.4, c: 'deep', r: 1, line: 0.7 },
      { s: 'poly', pts: [[-2.8, -15.3], [2.8, -15.3]], c: 'ink', line: 0.7, open: true },
    ],
    kneel: [
      { s: 'box', p: [-2.8, -17], w: 5.6, h: 5, c: 'deep', r: 1, line: 0.7 },
    ],
  },
  bedroll: {
    name: 'Haversack and bedroll', fits: 'pack', on: 'pack', len: 0,
    side: [],
    back: [
      { s: 'box', p: [-2.8, -17], w: 5.6, h: 5.4, c: 'deep', r: 1, line: 0.7 },
      { s: 'poly', pts: [[-2.8, -15.3], [2.8, -15.3]], c: 'ink', line: 0.7, open: true },
      { s: 'slab', a: [-3.75, -17.3], b: [3.75, -17.3], w: 2.4, c: 'col' },
      { s: 'poly', pts: [[-1.87, -18.5], [-1.87, -16.1]], c: 'ink', line: 0.6, open: true },
      { s: 'poly', pts: [[1.88, -18.5], [1.88, -16.1]], c: 'ink', line: 0.6, open: true },
    ],
    kneel: [
      { s: 'box', p: [-2.8, -17], w: 5.6, h: 5, c: 'deep', r: 1, line: 0.7 },
    ],
  },
  ammo: {
    name: 'Ammo box', fits: 'pack', on: 'pack', len: 0,
    side: [
      { s: 'box', p: [-5.6, -5], w: 3.6, h: 5, c: 'deep', line: 0.7 },
    ],
    back: [
      { s: 'box', p: [-2.8, -17], w: 5.6, h: 5.4, c: 'deep', r: 1, line: 0.7 },
      { s: 'poly', pts: [[-2.8, -15.3], [2.8, -15.3]], c: 'ink', line: 0.7, open: true },
      { s: 'box', p: [-3.6, -16.4], w: 7.2, h: 6.4, c: 'deep', r: 1, line: 0.7 },
    ],
    kneel: [
      { s: 'box', p: [-2.8, -17], w: 5.6, h: 5, c: 'deep', r: 1, line: 0.7 },
    ],
  },
  alice: {
    name: 'Frame pack (Vietnam)', fits: 'pack', on: 'pack', len: 0,
    side: [
      { s: 'box', p: [-6.4, -7], w: 4.6, h: 7.2, c: 'deep', r: 1.3, line: 0.7 },
      { s: 'box', p: [-5.6, -3.2], w: 2.2, h: 2.6, c: 'deep', r: 0.5, line: 0.7 },
    ],
    back: [
      { s: 'box', p: [-4.7, -14.6], w: 1.8, h: 3.2, c: 'deep', r: 0.5, line: 0.7 },
      { s: 'box', p: [2.9, -14.6], w: 1.8, h: 3.2, c: 'deep', r: 0.5, line: 0.7 },
      { s: 'box', p: [-3.3, -18.4], w: 6.6, h: 7.4, c: 'deep', r: 1.3, line: 0.7 },
      { s: 'poly', pts: [[-3.3, -15.8], [0, -14.8], [3.3, -15.8]], c: 'ink', line: 0.7, open: true, curve: [1] },
      { s: 'box', p: [-0.5, -15.6], w: 1, h: 2.2, c: 'col' },
    ],
  },
  knapsack: {
    name: 'Knapsack and blanket (Napoleonic)', fits: 'pack', on: 'pack', len: 0,
    side: [
      { s: 'box', p: [-5.8, -6], w: 4, h: 5.4, c: 'deep', line: 0.7 },
      { s: 'ell', p: [-3.9, -6.9], rx: 2.6, ry: 1.5, c: 'col', line: 0.6 },
    ],
    back: [
      { s: 'box', p: [-3.5, -16.9], w: 7, h: 6.2, c: 'deep', r: 0.5, line: 0.7 },
      { s: 'poly', pts: [[-1.8, -16.9], [-1.8, -10.7]], c: 'col', line: 0.6, open: true },
      { s: 'poly', pts: [[1.8, -16.9], [1.8, -10.7]], c: 'col', line: 0.6, open: true },
      { s: 'slab', a: [-4.2, -18], b: [4.2, -18], w: 2.4, c: 'col' },
      { s: 'poly', pts: [[-2.1, -19.2], [-2.1, -16.8]], c: 'ink', line: 0.6, open: true },
      { s: 'poly', pts: [[2.1, -19.2], [2.1, -16.8]], c: 'ink', line: 0.6, open: true },
    ],
  },
  assault: {
    name: 'Assault pack (modern)', fits: 'pack', on: 'pack', len: 0,
    side: [
      { s: 'box', p: [-6, -7.6], w: 4, h: 6.8, c: 'deep', r: 1, line: 0.7 },
      { s: 'poly', pts: [[-5.5, -5.6], [-2.5, -5.6]], c: 'col', line: 0.45, open: true },
      { s: 'poly', pts: [[-5.5, -4.2], [-2.5, -4.2]], c: 'col', line: 0.45, open: true },
      { s: 'poly', pts: [[-5.5, -2.8], [-2.5, -2.8]], c: 'col', line: 0.45, open: true },
    ],
    back: [
      { s: 'box', p: [-3.3, -17.8], w: 6.6, h: 7.2, c: 'deep', r: 1, line: 0.7 },
      { s: 'slab', a: [-1, -18.3], b: [1, -18.3], w: 0.7, c: 'deep' },
      { s: 'poly', pts: [[-2.6, -15.8], [2.6, -15.8]], c: 'col', line: 0.45, open: true },
      { s: 'poly', pts: [[-2.6, -14.4], [2.6, -14.4]], c: 'col', line: 0.45, open: true },
      { s: 'poly', pts: [[-2.6, -13], [2.6, -13]], c: 'col', line: 0.45, open: true },
      { s: 'poly', pts: [[-1.3, -16.2], [-1.3, -12.6]], c: 'ink', line: 0.4, open: true },
      { s: 'poly', pts: [[0, -16.2], [0, -12.6]], c: 'ink', line: 0.4, open: true },
      { s: 'poly', pts: [[1.3, -16.2], [1.3, -12.6]], c: 'ink', line: 0.4, open: true },
    ],
  },
}

// Worn kit the unit lab switches on and off (LOOK.kits.*.plates and the like), drawn in this order. front and
// back sit on the standing body like packs, side on the hip, torso along a leaning or lying torso (x = 0 at the
// hip, 10 at the shoulders, y across it towards the chest).
export const WORN: Record<string, GearPiece> = {
  plates: {
    name: 'Plate carrier vest (modern)', fits: 'worn', on: 'body', len: 0,
    side: [
      { s: 'slab', a: [-0.1, -0.9], b: [0.85, -5.6], w: 7, c: 'col' },
      { s: 'box', p: [2.4, -3.7], w: 1.5, h: 2.6, c: 'deep', r: 0.3, line: 0.55 },
    ],
    front: [
      { s: 'slab', a: [-2.3, -17.3], b: [-2.3, -15.6], w: 1.3, c: 'col' },
      { s: 'slab', a: [2.3, -17.3], b: [2.3, -15.6], w: 1.3, c: 'col' },
      { s: 'poly', pts: [[-3.6, -16.4], [3.6, -16.4], [3.7, -11.2], [-3.7, -11.2]], c: 'col', line: 0.7 },
      { s: 'box', p: [-2.8, -13.7], w: 1.6, h: 2.4, c: 'deep', r: 0.3, line: 0.55 },
      { s: 'box', p: [-0.8, -13.7], w: 1.6, h: 2.4, c: 'deep', r: 0.3, line: 0.55 },
      { s: 'box', p: [1.2, -13.7], w: 1.6, h: 2.4, c: 'deep', r: 0.3, line: 0.55 },
    ],
    back: [
      { s: 'slab', a: [-2.3, -17.3], b: [-2.3, -15.6], w: 1.3, c: 'col' },
      { s: 'slab', a: [2.3, -17.3], b: [2.3, -15.6], w: 1.3, c: 'col' },
      { s: 'poly', pts: [[-3.6, -16.4], [3.6, -16.4], [3.7, -11.2], [-3.7, -11.2]], c: 'col', line: 0.7 },
      { s: 'poly', pts: [[-3, -15.2], [3, -15.2]], c: 'deep', line: 0.5, open: true },
      { s: 'poly', pts: [[-3, -13.8], [3, -13.8]], c: 'deep', line: 0.5, open: true },
      { s: 'poly', pts: [[-3, -12.4], [3, -12.4]], c: 'deep', line: 0.5, open: true },
      { s: 'slab', a: [-0.9, -16.8], b: [0.9, -16.8], w: 0.7, c: 'deep' },
    ],
    torso: [
      { s: 'slab', a: [1.4, 0], b: [8.6, 0], w: 6.8, c: 'col' },
      { s: 'box', p: [3.4, 2.3], w: 1.6, h: 1.8, c: 'deep', r: 0.3, line: 0.55 },
    ],
  },
  crossbelts: {
    name: 'Crossed belts (Napoleonic)', fits: 'worn', on: 'body', len: 0,
    side: [
      { s: 'slab', a: [-0.9, -5.7], b: [2.3, -0.8], w: 1, c: 'light' },
    ],
    front: [
      { s: 'slab', a: [-2.5, -16.1], b: [2.4, -11], w: 1, c: 'light' },
      { s: 'slab', a: [2.5, -16.1], b: [-2.4, -11], w: 1, c: 'light' },
      { s: 'ball', p: [0, -13.5], r: 0.75, c: 'light', line: 0.4 },
    ],
    back: [
      { s: 'slab', a: [-2.5, -16.1], b: [2.4, -11], w: 1, c: 'light' },
      { s: 'slab', a: [2.5, -16.1], b: [-2.4, -11], w: 1, c: 'light' },
    ],
    torso: [
      { s: 'slab', a: [9.2, -2.1], b: [1.2, 2.1], w: 1.1, c: 'light' },
      { s: 'slab', a: [9.2, 2.1], b: [1.2, -2.1], w: 1.1, c: 'light' },
      { s: 'ball', p: [5.2, 0], r: 0.7, c: 'light', line: 0.4 },
    ],
  },
  bandolier: {
    name: 'Ammo bandolier', fits: 'worn', on: 'body', len: 0,
    side: [
      { s: 'slab', a: [-0.9, -5.7], b: [2.3, -0.6], w: 1.4, c: 'deep' },
      { s: 'ball', p: [0.7, -3.25], r: 0.45, c: 'light' },
    ],
    front: [
      { s: 'slab', a: [-2.5, -16.1], b: [2.5, -10.9], w: 1.4, c: 'deep' },
      { s: 'ball', p: [-1.25, -14.8], r: 0.45, c: 'light' },
      { s: 'ball', p: [0, -13.5], r: 0.45, c: 'light' },
      { s: 'ball', p: [1.25, -12.2], r: 0.45, c: 'light' },
    ],
    back: [
      { s: 'slab', a: [2.5, -16.1], b: [-2.5, -10.9], w: 1.4, c: 'deep' },
      { s: 'ball', p: [1.25, -14.8], r: 0.45, c: 'light' },
      { s: 'ball', p: [0, -13.5], r: 0.45, c: 'light' },
      { s: 'ball', p: [-1.25, -12.2], r: 0.45, c: 'light' },
    ],
    torso: [
      { s: 'slab', a: [9.2, -2.1], b: [1.2, 2.1], w: 1.4, c: 'deep' },
      { s: 'ball', p: [6.8, -0.84], r: 0.45, c: 'light' },
      { s: 'ball', p: [4.8, 0.21], r: 0.45, c: 'light' },
      { s: 'ball', p: [2.8, 1.26], r: 0.45, c: 'light' },
    ],
  },
  pouches: {
    name: 'Belt pouches', fits: 'worn', on: 'body', len: 0,
    side: [
      { s: 'slab', a: [-2.6, -0.8], b: [2.8, -1.1], w: 0.8, c: 'deep' },
      { s: 'box', p: [0.9, -2.4], w: 1.6, h: 1.8, c: 'deep', r: 0.3, line: 0.6 },
    ],
    front: [
      { s: 'slab', a: [-3, -11.1], b: [3, -11.1], w: 0.8, c: 'deep' },
      { s: 'box', p: [-2.5, -12.4], w: 1.5, h: 1.7, c: 'deep', r: 0.3, line: 0.6 },
      { s: 'box', p: [1, -12.4], w: 1.5, h: 1.7, c: 'deep', r: 0.3, line: 0.6 },
    ],
    back: [
      { s: 'slab', a: [-3, -11.1], b: [3, -11.1], w: 0.8, c: 'deep' },
      { s: 'box', p: [-0.8, -12.4], w: 1.5, h: 1.7, c: 'deep', r: 0.3, line: 0.6 },
    ],
    torso: [
      { s: 'slab', a: [1, -2.4], b: [1, 2.4], w: 0.8, c: 'deep' },
      { s: 'box', p: [1, -0.06], w: 1.6, h: 1.8, c: 'deep', r: 0.3, line: 0.6 },
    ],
  },
  canteen: {
    name: 'Canteen', fits: 'worn', on: 'body', len: 0,
    side: [
      { s: 'ell', p: [-2.4, -0.4], rx: 1.1, ry: 1.5, c: 'deep', line: 0.6 },
    ],
    front: [
      { s: 'ell', p: [3.5, -10.7], rx: 1.1, ry: 1.5, c: 'deep', line: 0.6 },
    ],
    back: [
      { s: 'ell', p: [-3.5, -10.7], rx: 1.1, ry: 1.5, c: 'deep', line: 0.6 },
    ],
    torso: [
      { s: 'ell', p: [1, -2.5], rx: 1.1, ry: 1.5, c: 'deep', line: 0.6 },
    ],
  },
  radio: {
    name: 'Field radio', fits: 'worn', on: 'body', len: 0,
    side: [
      { s: 'box', p: [-5.6, -7.6], w: 3.4, h: 5.6, c: 'deep', r: 0.8, line: 0.7 },
      { s: 'poly', pts: [[-4.6, -7.6], [-6.8, -16.5]], c: 'ink', line: 0.6, open: true },
    ],
    front: [
      { s: 'poly', pts: [[2.4, -17], [3.4, -27.5]], c: 'ink', line: 0.6, open: true },
    ],
    back: [
      { s: 'box', p: [-2.7, -20.2], w: 5.4, h: 7, c: 'deep', r: 0.8, line: 0.7 },
      { s: 'ball', p: [-1.1, -18.6], r: 0.6, c: 'col' },
      { s: 'ball', p: [1.1, -18.6], r: 0.6, c: 'col' },
      { s: 'poly', pts: [[1.8, -20.2], [2.8, -29.5]], c: 'ink', line: 0.6, open: true },
    ],
  },
}

// ---------- vehicles ----------
// A tank is drawn in 3D from above at a slant: x runs forward along the hull (or the turret's aim), y across
// it, z up from the ground. block = a flat-sided block on a footprint (pts in order round the edge) from
// z0 to z1 ('top' = the top of the hull, set by the hull height), top and side colours; track adds road
// wheels and moving tread lines; pair draws it on both sides (or only the near side) of the centreline:
// the far copy before everything else, the near one in its place in the list.
// drum = a round turret; disc = a flat ellipse lying on top (hatch); dot = a ball; rod = a thin stroke;
// gun = the main gun (its length and thickness follow the look's barrel settings); shadow = on the ground.
// Turret shapes sit at the hull's turret point (at), their z measured up from the hull top, all scaled by
// the turret size. Colours as above, plus tread.
export type VPt = [number, number] | [number, number, number]
export type VShape = { name?: string } & (
  | { s: 'shadow'; pts: VPt[] }
  | { s: 'block'; pts: VPt[]; z0: number; z1: number | 'top'; top: string; side: string; track?: boolean; pair?: 'both' | 'near' }
  | { s: 'drum'; p: VPt; r: number; z0: number; z1: number; top: string; side: string; k?: number }
  | { s: 'disc'; p: VPt; z: number; rx: number; ry: number; c: string; ink?: string; line?: number }
  | { s: 'dot'; p: VPt; r: number; c: string; line?: number }
  | { s: 'rod'; a: VPt; b: VPt; w: number; c?: string }
  | { s: 'gun'; z: number; len: number; w: number; muzzle: number })
export interface VehiclePart { name: string; at?: number; on?: 'hull' | 'turret'; shapes: VShape[] }

export const HULLS: Record<string, VehiclePart> = {
  tracked: {
    name: 'Tracked hull', at: -2,
    shapes: [
      { s: 'shadow', pts: [[19, 13], [19, -13], [-18, -13], [-18, 13]] },
      { s: 'block', pts: [[15.5, 6], [15.5, -6], [-15.5, -6], [-15.5, 6]], z0: 2, z1: 'top', top: 'col', side: 'deep' },
      { s: 'block', pts: [[17.5, 11.5], [17.5, 5.5], [-17.5, 5.5], [-17.5, 11.5]], z0: 0, z1: 6, top: 'tread', side: 'tread', track: true, pair: 'both' },
    ],
  },
}

// turrets: TankLook.turret picks one
export const TURRETS: Record<string, VehiclePart> = {
  round: {
    name: 'Round',
    shapes: [
      { s: 'drum', p: [0, 0], r: 6.8, z0: 0, z1: 4.5, top: 'light', side: 'deep', k: 0.92 },
      { s: 'gun', z: 2.2, len: 20, w: 3, muzzle: 1.9 },
    ],
  },
  box: {
    name: 'Boxy',
    shapes: [
      { s: 'block', pts: [[6.5, 5.5], [6.5, -5.5], [-8.5, -5.5], [-8.5, 5.5]], z0: 0, z1: 4.5, top: 'light', side: 'deep' },
      { s: 'gun', z: 2.2, len: 20, w: 3, muzzle: 1.9 },
    ],
  },
  wedge: {
    name: 'Angled wedge (modern)',
    shapes: [
      { s: 'block', pts: [[9.5, 0], [4.5, 6.2], [-8.5, 6.2], [-10, 4.5], [-10, -4.5], [-8.5, -6.2], [4.5, -6.2]], z0: 0, z1: 4, top: 'light', side: 'deep' },
      { s: 'gun', z: 2.2, len: 20, w: 3, muzzle: 1.9 },
    ],
  },
}

// extras a tank look switches on (TankLook.skirts and the like), drawn in this order after the turret or hull
export const TANK_KIT: Record<string, VehiclePart> = {
  skirts: {
    name: 'Armor skirts (modern)', on: 'hull',
    shapes: [
      { s: 'block', pts: [[15, 11.76], [15, 10.86], [-15, 10.86], [-15, 11.76]], z0: 2.4, z1: 6.4, top: 'col', side: 'col', pair: 'near' },
    ],
  },
  hatch: {
    name: 'Hatch on the turret', on: 'turret',
    shapes: [
      { s: 'disc', p: [-2, 0], z: 4.5, rx: 2.4, ry: 1.3, c: 'col', ink: 'deep', line: 0.6 },
    ],
  },
  smoke: {
    name: 'Smoke launchers (modern)', on: 'turret',
    shapes: [
      { s: 'dot', p: [1.5, -7, 3], r: 0.75, c: 'deep', line: 0.4 },
      { s: 'dot', p: [2.8, -7, 3], r: 0.75, c: 'deep', line: 0.4 },
      { s: 'dot', p: [4.1, -7, 3], r: 0.75, c: 'deep', line: 0.4 },
      { s: 'dot', p: [1.5, 7, 3], r: 0.75, c: 'deep', line: 0.4 },
      { s: 'dot', p: [2.8, 7, 3], r: 0.75, c: 'deep', line: 0.4 },
      { s: 'dot', p: [4.1, 7, 3], r: 0.75, c: 'deep', line: 0.4 },
    ],
  },
  turretMg: {
    name: 'Machine gun on the roof', on: 'turret',
    shapes: [
      { s: 'rod', a: [0, 3, 5.7], b: [7, 3, 5.7], w: 1, c: 'ink' },
      { s: 'rod', a: [0, 3, 4.5], b: [0, 3, 5.7], w: 1.4, c: 'ink' },
    ],
  },
}
