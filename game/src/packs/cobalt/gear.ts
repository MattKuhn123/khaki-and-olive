// COBALT & CRIMSON gear: the people in cobalt, the machines in crimson.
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
  pulse: {
    name: 'Pulse rifle', fits: 'rifle', on: 'hands', len: 14,
    side: [
      { s: 'slab', a: [0, 0.3], b: [3, 0], w: 2.8, name: 'Stock' },
      { s: 'slab', a: [3, 0], b: [10, 0], w: 3, name: 'Body' },
      { s: 'slab', a: [4.4, -0.3], b: [8.8, -0.3], w: 1, c: '#7ff0ff', name: 'Glow cell' },
      { s: 'slab', a: [5, 1.6], b: [5.4, 3.4], w: 1.4, name: 'Grip' },
      { s: 'slab', a: [10, 0], b: [14, 0], w: 1.7, name: 'Barrel' },
      { s: 'ball', p: [0.2, 0, 1], r: 0.8, c: '#7ff0ff' },
    ],
    top: [
      { s: 'slab', a: [0, 0], b: [14, 0], w: 2.4 },
      { s: 'slab', a: [3.5, 0], b: [8.4, 0], w: 0.84, c: '#7ff0ff' },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.8, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.9, c: '#7ff0ff' },
    ],
  },
  linegun: {
    name: 'Machine rifle', fits: 'rifle', on: 'hands', len: 14,
    side: [
      { s: 'slab', a: [1, 0], b: [15, 0], w: 1.2, name: 'Barrel' },
      { s: 'poly', pts: [[0, -1.4], [6.4, -1.4], [9.4, 0.4], [4.4, 1.8], [0, 1.2]], c: 'col', line: 0.7, name: 'Body' },
      { s: 'slab', a: [2, 0], b: [5, 0], w: 0.7, c: '#ff3b2e', name: 'Glow cell' },
    ],
    top: [
      { s: 'slab', a: [0, 0], b: [14, 0], w: 2 },
      { s: 'slab', a: [3.5, 0], b: [8.4, 0], w: 0.7, c: '#ff3b2e' },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.8, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.9, c: '#ff3b2e' },
    ],
  },
  bayonet: {
    name: 'Blade', fits: 'rifle', on: 'muzzle', len: 3.4,
    side: [
      { s: 'slab', a: [0, 0, 1], b: [3.4, 0, 1], w: 0.7, c: 'light' },
    ],
  },
  repeater: {
    name: 'Repeater', fits: 'mg', on: 'hands', len: 15, bipod: true,
    side: [
      { s: 'slab', a: [0, 0], b: [6.4, 0], w: 5, c: 'col', name: 'Body' },
      { s: 'slab', a: [1.4, -0.4], b: [4.8, -0.4], w: 1.3, c: '#7ff0ff', name: 'Glow cell' },
      { s: 'slab', a: [6.4, -1.3], b: [15, -1.3], w: 1.4 },
      { s: 'slab', a: [6.4, 1.3], b: [15, 1.3], w: 1.4 },
      { s: 'slab', a: [6.4, 0], b: [15, 0], w: 1.4, c: 'light' },
      { s: 'slab', a: [9.6, -1.9], b: [9.6, 1.9], w: 1.1 },
      { s: 'slab', a: [14.2, -1.9], b: [14.2, 1.9], w: 1.1 },
    ],
    top: [
      { s: 'slab', a: [0, 0], b: [15, 0], w: 3.4 },
      { s: 'slab', a: [3.75, 0], b: [9, 0], w: 1.19, c: '#7ff0ff' },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 2.2, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 1.1, c: '#7ff0ff' },
    ],
  },
  autogun: {
    name: 'Autogun', fits: 'mg', on: 'hands', len: 15,
    side: [
      { s: 'slab', a: [0, 0], b: [6.4, 0], w: 5, c: 'col', name: 'Body' },
      { s: 'slab', a: [1.4, -0.4], b: [4.8, -0.4], w: 1.3, c: '#ff3b2e', name: 'Glow cell' },
      { s: 'slab', a: [6.4, -1.3], b: [15, -1.3], w: 1.4 },
      { s: 'slab', a: [6.4, 1.3], b: [15, 1.3], w: 1.4 },
      { s: 'slab', a: [6.4, 0], b: [15, 0], w: 1.4, c: 'light' },
      { s: 'slab', a: [9.6, -1.9], b: [9.6, 1.9], w: 1.1 },
      { s: 'slab', a: [14.2, -1.9], b: [14.2, 1.9], w: 1.1 },
    ],
    top: [
      { s: 'slab', a: [0, 0], b: [15, 0], w: 3.4 },
      { s: 'slab', a: [3.75, 0], b: [9, 0], w: 1.19, c: '#ff3b2e' },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 2.2, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 1.1, c: '#ff3b2e' },
    ],
  },
  guided: {
    name: 'Guided launcher', fits: 'bazooka', on: 'hands', len: 16, mid: true, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [16, 0], w: 5, name: 'Tube' },
      { s: 'slab', a: [0.4, 0], b: [2, 0], w: 6 },
      { s: 'slab', a: [14, 0], b: [15.8, 0], w: 6, c: 'light' },
      { s: 'slab', a: [4, 0.2], b: [12, 0.2], w: 1, c: '#7ff0ff', name: 'Glow strip' },
      { s: 'slab', a: [8, -3.4], b: [11.4, -3.4], w: 2.2, name: 'Sight' },
      { s: 'ball', p: [11.8, -3.4], r: 0.9, c: '#7ff0ff' },
    ],
    top: [
      { s: 'slab', a: [0, 0], b: [16, 0], w: 3.8 },
      { s: 'slab', a: [4, 0], b: [9.6, 0], w: 1.3299999999999998, c: '#7ff0ff' },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 3, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 1.5, c: '#7ff0ff' },
    ],
    rear: [
      { s: 'ball', p: [0, 0], r: 3.2, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.7, c: '#0b1117' },
    ],
  },
  lance: {
    name: 'Lance', fits: 'bazooka', on: 'hands', len: 16, mid: true, noFlip: true,
    side: [
      { s: 'slab', a: [1, 0], b: [15, 0], w: 2.6, name: 'Tube' },
      { s: 'poly', pts: [[2, -1.4], [-1.6, -3.2], [-1.6, 3.2], [2, 1.4]], c: 'deep', line: 0.7, name: 'Blast cone' },
      { s: 'poly', pts: [[14.4, -2.4], [19.6, 0], [14.4, 2.4]], c: '#ff3b2e', line: 0.7, name: 'Warhead' },
      { s: 'slab', a: [6, -2], b: [9, -2], w: 1.4 },
    ],
    top: [
      { s: 'slab', a: [0, 0], b: [16, 0], w: 2.6 },
      { s: 'slab', a: [4, 0], b: [9.6, 0], w: 0.9099999999999999, c: '#ff3b2e' },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 2.6, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 1.3, c: '#ff3b2e' },
    ],
    rear: [
      { s: 'ball', p: [0, 0], r: 3, c: 'deep', line: 0.8 },
      { s: 'ball', p: [0, 0], r: 1.6, c: '#0b0a0d' },
    ],
  },
  caster: {
    name: 'Arc caster', fits: 'flame', on: 'hands', len: 11,
    side: [
      { s: 'slab', a: [0, 0], b: [6.4, 0], w: 3, name: 'Body' },
      { s: 'slab', a: [6.4, 0], b: [8.4, 0], w: 1.8 },
      { s: 'poly', pts: [[8, -2.2], [12, -1.5]], c: 'steel', line: 1.1, open: true, name: 'Prong' },
      { s: 'poly', pts: [[8, 2.2], [12, 1.5]], c: 'steel', line: 1.1, open: true, name: 'Prong' },
      { s: 'slab', a: [8, -2.2], b: [8, 2.2], w: 1.3 },
      { s: 'slab', a: [2.4, -1.4], b: [2.4, 1.4], w: 0.9, c: '#9ff0ff' },
      { s: 'slab', a: [4.4, -1.4], b: [4.4, 1.4], w: 0.9, c: '#9ff0ff' },
      { s: 'ball', p: [1, 0, 1], r: 2.2, c: '#c8f7ff', lit: true },
    ],
    top: [
      { s: 'slab', a: [0, 0], b: [11, 0], w: 2.4 },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 2, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 1.1, c: '#9ff0ff' },
      { s: 'ball', p: [0, 0], r: 1.9, c: '#c8f7ff', lit: true },
    ],
  },
  coils: {
    name: 'Arc coils', fits: 'flame', on: 'back', len: 0,
    side: [
      { s: 'box', p: [-3.8, -7.4], w: 4.2, h: 8.6, c: '#5f86ad', r: 1.6, line: 0.7 },
      { s: 'box', p: [-2.6, -5.8], w: 1.3, h: 5.2, c: '#9ff0ff', r: 0.5 },
    ],
    end: [
      { s: 'box', p: [-4.8, -5.8], w: 1.8, h: 5.4, c: '#5f86ad' },
      { s: 'box', p: [3, -5.8], w: 1.8, h: 5.4, c: '#5f86ad' },
    ],
    rear: [
      { s: 'box', p: [-3.8, -7.2], w: 7.6, h: 8, c: '#5f86ad', r: 1.6, line: 0.7 },
      { s: 'box', p: [-2.4, -5.6], w: 1.3, h: 4.8, c: '#9ff0ff', r: 0.5 },
      { s: 'box', p: [1.1, -5.6], w: 1.3, h: 4.8, c: '#9ff0ff', r: 0.5 },
    ],
  },
  shockpack: {
    name: 'Shock pack', fits: 'flame', on: 'back', len: 0,
    side: [
      { s: 'poly', pts: [[-4.4, -6.6], [-0.2, -8.4], [0.4, 0.6], [-3.4, 1.4]], c: '#6b2320', line: 0.7 },
      { s: 'poly', pts: [[-3, -5.6], [-1.6, -6]], c: '#ff8a96', line: 1.1, open: true },
      { s: 'poly', pts: [[-2.8, -3.4], [-1.3, -3.8]], c: '#ff8a96', line: 1.1, open: true },
    ],
    end: [
      { s: 'slab', a: [-4, -6.4], b: [-3.2, -1], w: 1.6, c: '#6b2320' },
      { s: 'slab', a: [4, -6.4], b: [3.2, -1], w: 1.6, c: '#6b2320' },
    ],
    rear: [
      { s: 'poly', pts: [[-4, -7.8], [4, -7.8], [3, 0.8], [-3, 0.8]], c: '#6b2320', line: 0.7 },
      { s: 'poly', pts: [[-2.2, -5.6], [2.2, -5.6]], c: '#ff8a96', line: 1.1, open: true },
      { s: 'poly', pts: [[-1.9, -3.4], [1.9, -3.4]], c: '#ff8a96', line: 1.1, open: true },
    ],
  },
  fuser: {
    name: 'Field fuser', fits: 'engineer', on: 'hands', len: 12, noFlip: true,
    side: [
      { s: 'slab', a: [0, 0], b: [12, 0], w: 1.3, name: 'Shaft' },
      { s: 'slab', a: [3, 0], b: [6, 0], w: 2.2, c: 'light', name: 'Grip' },
      { s: 'poly', pts: [[0, -2, 1], [3.6, -1.4, 1], [3.6, 1.4, 1], [0, 2, 1]], c: 'col', line: 0.6, name: 'Head' },
      { s: 'slab', a: [4, -1, 1], b: [4, 1, 1], w: 0.9, c: '#7ff0ff' },
    ],
    end: [
      { s: 'ball', p: [0, 0], r: 1.8, c: 'deep', line: 0.7 },
      { s: 'ball', p: [0, 0], r: 0.9, c: '#7ff0ff' },
    ],
  },
}

// the piece each kind of soldier holds when its kit names none
export const GEAR_DEFAULT: Record<string, string> = { rifle: 'pulse', mg: 'repeater', bazooka: 'guided', flame: 'caster', engineer: 'fuser', tanks: 'coils' }

// Hats, drawn round the centre of the head: side (facing +x), front and back views.
export const HATS: Record<string, GearPiece> = {
  sealed: {
    name: 'Sealed helmet', fits: 'hat', on: 'head', len: 0,
    side: [
      { s: 'poly', pts: [[-3.3, 0.8], [-3.6, -1.6], [-2.4, -3.8], [0.4, -4], [3.2, -3.9], [3.7, -1.6], [3.5, 0.6], [2.6, 2.4], [-1.6, 2.5]], c: 'col', line: 0.7, curve: [2, 4], name: 'Shell' },
      { s: 'poly', pts: [[0.4, -2.2], [3.7, -2.1], [3.8, 0], [3.2, 0.7], [0.9, 0.5]], c: '#12283a', line: 0.6, name: 'Visor' },
      { s: 'poly', pts: [[1.4, -1.5], [3.2, -1.4]], c: '#7ff0ff', line: 0.6, open: true, name: 'Visor light' },
      { s: 'ball', p: [-1.3, -0.4], r: 1, c: 'deep', line: 0.5 },
    ],
    front: [
      { s: 'poly', pts: [[-3.5, 0.4], [-3.7, -2.4], [-2, -4.1], [2, -4.1], [3.7, -2.4], [3.5, 0.4], [2, 2.5], [-2, 2.5]], c: 'col', line: 0.7, name: 'Shell' },
      { s: 'poly', pts: [[-2.9, -2], [2.9, -2], [2.7, 0.2], [1.2, 0.8], [-1.2, 0.8], [-2.7, 0.2]], c: '#12283a', line: 0.6, name: 'Visor' },
      { s: 'poly', pts: [[-2, -1.3], [0.6, -1.3]], c: '#7ff0ff', line: 0.6, open: true, name: 'Visor light' },
    ],
    back: [
      { s: 'poly', pts: [[-3.5, 0.4], [-3.7, -2.4], [-2, -4.1], [2, -4.1], [3.7, -2.4], [3.5, 0.4], [2, 2.5], [-2, 2.5]], c: 'col', line: 0.7, name: 'Shell' },
      { s: 'box', p: [-1.4, -0.8], w: 2.8, h: 2, c: 'deep', r: 0.4, line: 0.5 },
      { s: 'slab', a: [-0.6, 0.2], b: [0.6, 0.2], w: 0.6, c: '#7ff0ff' },
    ],
  },
  slit: {
    name: 'Machine head', fits: 'hat', on: 'head', len: 0,
    side: [
      { s: 'poly', pts: [[-2.4, 2.2], [-3, -1.2], [-1.4, -4.4], [1.2, -4], [3.9, -1.4], [3.3, 0.6], [1.6, 2.8]], c: 'col', line: 0.7, name: 'Plate' },
      { s: 'poly', pts: [[-3, -1.2], [-1.4, -4.4], [1.2, -4], [0.2, -1.4]], c: 'light', line: 0.4 },
      { s: 'slab', a: [1, -0.9], b: [3.6, -0.7], w: 1, c: '#ff3b2e', name: 'Slit' },
    ],
    front: [
      { s: 'poly', pts: [[-2.7, -1], [-1.6, -4.4], [1.6, -4.4], [2.7, -1], [1.3, 2.8], [-1.3, 2.8]], c: 'col', line: 0.7, name: 'Plate' },
      { s: 'poly', pts: [[-1.6, -4.4], [1.6, -4.4], [0, -1.8]], c: 'light', line: 0.4 },
      { s: 'slab', a: [-1.9, -0.7], b: [1.9, -0.7], w: 1, c: '#ff3b2e', name: 'Slit' },
    ],
    back: [
      { s: 'poly', pts: [[-2.7, -1], [-1.6, -4.4], [1.6, -4.4], [2.7, -1], [1.3, 2.8], [-1.3, 2.8]], c: 'col', line: 0.7, name: 'Plate' },
      { s: 'slab', a: [0, -3.4], b: [0, 1.6], w: 1, c: 'deep' },
    ],
  },
}

// Packs: the back view sits on the standing back (y = 0 at the feet; moved down for a kneeling man), kneel is
// the back view when kneeling (falls back to back), side sits on the hip, facing +x.
export const PACKS: Record<string, GearPiece> = {
  none: {
    name: 'None', fits: 'pack', on: 'pack', len: 0, side: [], back: [],

  },
  power: {
    name: 'Power pack and antenna', fits: 'pack', on: 'pack', len: 0,
    side: [
      { s: 'poly', pts: [[-4.8, -7.4], [-7, -15]], c: 'ink', line: 0.6, open: true },
      { s: 'ball', p: [-7, -15], r: 0.6, c: '#7ff0ff' },
      { s: 'box', p: [-5.8, -7.8], w: 4, h: 6.6, c: 'col', r: 0.8, line: 0.7 },
      { s: 'box', p: [-4.9, -6.6], w: 1.1, h: 3.4, c: '#7ff0ff' },
    ],
    back: [
      { s: 'poly', pts: [[2, -17.4], [3, -25]], c: 'ink', line: 0.6, open: true },
      { s: 'ball', p: [3, -25], r: 0.6, c: '#7ff0ff' },
      { s: 'box', p: [-3, -17.6], w: 6, h: 6.8, c: 'col', r: 0.9, line: 0.7 },
      { s: 'box', p: [-1.9, -16.2], w: 1.2, h: 3.6, c: '#7ff0ff' },
      { s: 'box', p: [0.7, -16.2], w: 1.2, h: 3.6, c: '#7ff0ff' },
    ],
  },
  bigcells: {
    name: 'Heavy cells', fits: 'pack', on: 'pack', len: 0,
    side: [
      { s: 'box', p: [-7, -8.6], w: 5, h: 8, c: 'col', r: 0.9, line: 0.7 },
      { s: 'box', p: [-6, -7.4], w: 1.1, h: 5.4, c: '#7ff0ff' },
      { s: 'box', p: [-4.2, -7.4], w: 1.1, h: 5.4, c: '#7ff0ff' },
    ],
    back: [
      { s: 'box', p: [-3.9, -18.2], w: 7.8, h: 7.8, c: 'col', r: 0.9, line: 0.7 },
      { s: 'box', p: [-2.8, -16.8], w: 1.2, h: 5, c: '#7ff0ff' },
      { s: 'box', p: [-0.6, -16.8], w: 1.2, h: 5, c: '#7ff0ff' },
      { s: 'box', p: [1.6, -16.8], w: 1.2, h: 5, c: '#7ff0ff' },
    ],
  },
  vent: {
    name: 'Heat sink', fits: 'pack', on: 'pack', len: 0,
    side: [
      { s: 'poly', pts: [[-2, -7], [-5, -7.8], [-4.2, -2.6], [-2, -1.8]], c: 'col', line: 0.7 },
      { s: 'slab', a: [-4, -6.2], b: [-2.4, -5.9], w: 0.5, c: '#ff3b2e' },
      { s: 'slab', a: [-3.9, -4.6], b: [-2.4, -4.3], w: 0.5, c: '#ff3b2e' },
    ],
    back: [
      { s: 'poly', pts: [[-3.2, -17.6], [3.2, -17.6], [2.2, -12.2], [-2.2, -12.2]], c: 'col', line: 0.7 },
      { s: 'slab', a: [-1.8, -16], b: [1.8, -16], w: 0.6, c: '#ff3b2e' },
      { s: 'slab', a: [-1.5, -14.2], b: [1.5, -14.2], w: 0.6, c: '#ff3b2e' },
    ],
  },
  drum: {
    name: 'Ammo drum', fits: 'pack', on: 'pack', len: 0,
    side: [
      { s: 'ball', p: [-4.4, -5], r: 3.3, c: 'col', line: 0.7 },
      { s: 'ball', p: [-4.4, -5], r: 1.3, c: '#ff3b2e', line: 0.6 },
    ],
    back: [
      { s: 'ball', p: [0, -14.6], r: 3.7, c: 'col', line: 0.7 },
      { s: 'ball', p: [0, -14.6], r: 1.5, c: '#ff3b2e', line: 0.6 },
    ],
  },
}

// Worn kit the unit lab switches on and off (LOOK.kits.*.plates and the like), drawn in this order. front and
// back sit on the standing body like packs, side on the hip, torso along a leaning or lying torso (x = 0 at the
// hip, 10 at the shoulders, y across it towards the chest).
export const WORN: Record<string, GearPiece> = {
  plates: {
    name: 'Hard armor', fits: 'worn', on: 'body', len: 0,
    side: [
      { s: 'slab', a: [0.1, -1.6], b: [0.9, -5.9], w: 6.8, c: 'col', name: 'Chest plate' },
      { s: 'slab', a: [2.4, -4.6], b: [2.7, -5.6], w: 1.1, c: '#7ff0ff', name: 'Chest light' },
      { s: 'slab', a: [-2.8, -0.2], b: [2.8, -0.4], w: 1.5, c: 'deep', name: 'Belt' },
    ],
    front: [
      { s: 'poly', pts: [[-4, -17], [4, -17], [4.2, -14], [2.6, -11.6], [-2.6, -11.6], [-4.2, -14]], c: 'col', line: 0.7, name: 'Chest plate' },
      { s: 'poly', pts: [[0, -16.6], [0, -12]], c: 'deep', line: 0.6, open: true },
      { s: 'box', p: [1, -15.8], w: 1.8, h: 1.2, c: '#7ff0ff' },
      { s: 'slab', a: [-3, -10.9], b: [3, -10.9], w: 1.3, c: 'deep', name: 'Belt' },
    ],
    back: [
      { s: 'poly', pts: [[-4, -17], [4, -17], [4.2, -14], [2.6, -11.6], [-2.6, -11.6], [-4.2, -14]], c: 'col', line: 0.7, name: 'Back plate' },
      { s: 'slab', a: [-3, -10.9], b: [3, -10.9], w: 1.3, c: 'deep', name: 'Belt' },
    ],
    torso: [
      { s: 'slab', a: [1.8, 0], b: [9, 0], w: 6.4, c: 'col', name: 'Chest plate' },
      { s: 'slab', a: [6.4, 1.2], b: [7.6, 1.2], w: 1, c: '#7ff0ff', name: 'Chest light' },
      { s: 'slab', a: [0.4, -2.4], b: [0.4, 2.4], w: 1.3, c: 'deep', name: 'Belt' },
    ],
  },
  crossbelts: {
    name: 'Machine chassis', fits: 'worn', on: 'body', len: 0,
    side: [
      { s: 'poly', pts: [[-2.4, -3.4], [-2.6, -6.8], [3.4, -7], [4.4, -5], [1.6, -2.8]], c: 'col', line: 0.7, name: 'Chest' },
      { s: 'slab', a: [-1.6, -1.9], b: [1.8, -2.1], w: 0.8, c: 'deep', name: 'Rib' },
      { s: 'slab', a: [-1.8, -0.5], b: [1.8, -0.7], w: 0.8, c: 'deep', name: 'Rib' },
    ],
    front: [
      { s: 'poly', pts: [[-4.3, -17.2], [4.3, -17.2], [3.4, -14.6], [0, -13], [-3.4, -14.6]], c: 'col', line: 0.7, name: 'Chest' },
      { s: 'slab', a: [-1.8, -12.4], b: [1.8, -12.4], w: 0.8, c: 'deep', name: 'Rib' },
      { s: 'slab', a: [-1.8, -11.2], b: [1.8, -11.2], w: 0.8, c: 'deep', name: 'Rib' },
      { s: 'ball', p: [0, -15.3], r: 0.8, c: '#ff3b2e' },
    ],
    back: [
      { s: 'poly', pts: [[-4.3, -17.2], [4.3, -17.2], [3.4, -14.6], [0, -13], [-3.4, -14.6]], c: 'col', line: 0.7, name: 'Back' },
      { s: 'slab', a: [-1.8, -12.4], b: [1.8, -12.4], w: 0.8, c: 'deep', name: 'Rib' },
      { s: 'slab', a: [-1.8, -11.2], b: [1.8, -11.2], w: 0.8, c: 'deep', name: 'Rib' },
    ],
    torso: [
      { s: 'poly', pts: [[3.6, -2.4], [8.8, -2.6], [9, 3], [6, 3.6], [3.2, 1.8]], c: 'col', line: 0.7, name: 'Chest' },
      { s: 'slab', a: [1.4, -2], b: [1.4, 2], w: 0.8, c: 'deep', name: 'Rib' },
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
    name: 'Tracked, armored', at: -3,
    shapes: [
      { s: 'shadow', pts: [[21, 14], [21, -14], [-19, -14], [-19, 14]] },
      { s: 'block', pts: [[18, 5], [18, -5], [13, -7.5], [-17, -7.5], [-17, 7.5], [13, 7.5]], z0: 2, z1: 'top', top: 'col', side: 'deep', name: 'Body' },
      { s: 'block', pts: [[20, 13.5], [20, 6.5], [-19, 6.5], [-19, 13.5]], z0: 0, z1: 7, top: 'tread', side: 'tread', track: true, pair: 'both', name: 'Track' },
      { s: 'block', pts: [[17, 14.4], [21, 8], [6, 7], [-18, 7], [-18, 14.4]], z0: 7, z1: 10, top: 'light', side: 'col', pair: 'both', name: 'Track guard' },
    ],
  },
  hover: {
    name: 'Hover', at: -2,
    shapes: [
      { s: 'shadow', pts: [[17, 11], [17, -11], [-18, -11], [-18, 11]] },
      { s: 'block', pts: [[12, 11.6], [15, 7], [-18, 7], [-16, 11.6]], z0: 3, z1: 5.4, top: '#7ff0ff', side: '#7ff0ff', pair: 'both', name: 'Lift glow' },
      { s: 'block', pts: [[20, 0.01], [13, 7], [-16, 7.5], [-18, 5], [-18, -5], [-16, -7.5], [13, -7]], z0: 5, z1: 'top', top: 'col', side: 'deep', name: 'Body' },
      { s: 'block', pts: [[17, 8], [12, 12], [-16, 12], [-19, 9.5], [-19, 6], [15, 6]], z0: 6, z1: 10.4, top: 'light', side: 'col', pair: 'both', name: 'Side pod' },
    ],
  },
}

// turrets: TankLook.turret picks one
export const TURRETS: Record<string, VehiclePart> = {
  round: {
    name: 'Hover turret',
    shapes: [
      { s: 'block', pts: [[9.5, 2.4], [5, 6], [-7, 6], [-9.5, 3], [-9.5, -3], [-7, -6], [5, -6], [9.5, -2.4]], z0: 0, z1: 4.6, top: 'light', side: 'col', name: 'Turret' },
      { s: 'block', pts: [[5, 2.4], [5, -2.4], [-2, -2.4], [-2, 2.4]], z0: 4.6, z1: 5.8, top: '#7ff0ff', side: '#7ff0ff', name: 'Sensor' },
      { s: 'gun', z: 2.2, len: 22, w: 3, muzzle: 1.8 },
    ],
  },
  slab: {
    name: 'Machine turret',
    shapes: [
      { s: 'block', pts: [[10, 3], [3, 8.4], [-10, 6.6], [-10, -6.6], [3, -8.4], [10, -3]], z0: 0, z1: 6, top: 'light', side: 'deep', name: 'Turret' },
      { s: 'block', pts: [[10.3, 2.6], [10.3, -2.6], [7.4, -4.6], [7.4, 4.6]], z0: 3.4, z1: 4.8, top: '#ff3b2e', side: '#ff3b2e', name: 'Slit' },
      { s: 'block', pts: [[1, 4], [1, -4], [-8, -4], [-8, 4]], z0: 6, z1: 8, top: 'col', side: 'deep', name: 'Top plate' },
      { s: 'gun', z: 2.4, len: 24, w: 4.6, muzzle: 2.8 },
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
