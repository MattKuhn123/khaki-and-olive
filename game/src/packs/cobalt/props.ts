// Map props: things painted into the ground as quiet scenery (looks only: nobody can pick them out,
// no radio or briefing mentions them, no marker, no prize). The map lab's Prop tool offers every one
// here, and a pack lists its own (a crashed probe, a fallen statue...). Shape them in the unit lab's
// Gear maker (Map props), and Send to game writes them back here.
//
// A prop is drawn from above, laid out for a size of 10: its shapes sit round (0, 0) with x to the
// right and y down, and the whole drawing scales with the size the map gives it (a long one, like the
// match or the groove, runs from x = -10 to 10, and its size is half its length). Shadows fall to
// the south-east, like the rocks.
// Shapes are the gear maker's (see gear.ts): slab (a round-ended stroke), bar (a square-ended stroke),
// ball, box, ell, poly. Every width scales with the prop. o = opacity (1 = as the colour says).
// Colours: any CSS colour, or one of the ground's own (so a prop sits right on every map):
// ground (the bare ground), snow (snow on snowy ground, else bare ground), snowfall (snow, or nothing
// where it doesn't snow), water, waterEdge, ripple, pools (marsh mud), reeds, shade (a soft shadow),
// ink (an outline).
import type { GearShape } from '../../data/gear'

export interface PropPiece {
  name: string // in the map lab's menu
  /** the size the map lab allows, and starts it at: [smallest, largest, start] */
  size: [number, number, number]
  /** the ground it waits in the Prop tool for (one prop per ground at most) */
  ground?: 'desert' | 'swamp' | 'alpine' | 'urban'
  /** drawn along a line: its size is half its length, and the map lab turns it by its end */
  long?: boolean
  /** a ring: the map lab picks it by its rim only, so you can click things inside it */
  hollow?: boolean
  /** a word on it in the map lab */
  note?: string
  shapes: GearShape[]
}

export const PROPS: Record<string, PropPiece> = {
  wreck: {
    name: 'Crashed ship', size: [50, 170, 90], ground: 'desert',
    shapes: [
      { s: 'ell', p: [1, 3.2], rx: 11, ry: 3.6, c: 'shade', name: 'Shadow' },
      { s: 'ell', p: [0, 0.6], rx: 11.4, ry: 4, c: 'rgba(60,24,24,.35)', name: 'Scorched ground' },
      { s: 'poly', pts: [[-10, -0.8], [-6.4, -2.8], [1.4, -3.2], [6.4, -2], [9.8, 0.2], [6.2, 2.2], [0.8, 3], [-6.8, 2.6], [-9.4, 1]], c: '#8d99a3', line: 0.14, name: 'Hull' },
      { s: 'poly', pts: [[-10, -0.8], [-6.4, -2.8], [1.4, -3.2], [6.4, -2], [9.8, 0.2], [-9.6, 0]], c: '#aeb9c1', name: 'Lit side' },
      { s: 'poly', pts: [[-5.6, 2.6], [-8, 6.8], [-4.8, 6.4], [-0.6, 3]], c: '#6f7b86', line: 0.14, name: 'Wing' },
      { s: 'poly', pts: [[-4, -3], [-6.6, -6], [-5, -6.2], [-0.8, -3.1]], c: '#7e8a94', line: 0.14, name: 'Broken wing' },
      { s: 'poly', pts: [[4.4, -1.6], [7, -0.7], [6.8, 0.7], [4.4, 1.1]], c: '#1a2c3c', line: 0.12, name: 'Cockpit' },
      { s: 'poly', pts: [[-3.6, -1.6], [-0.6, -2.2], [0.6, 0.4], [-1.4, 1.6], [-3.4, 0.6]], c: '#2a2428', line: 0.12, name: 'Torn hole' },
      { s: 'slab', a: [-9.6, -0.2], b: [-9.6, 1], w: 1.1, c: '#3a3d44', name: 'Engine' },
      { s: 'poly', pts: [[1.8, -3], [1.8, 2.8]], c: 'rgba(30,40,50,.5)', line: 0.14, open: true },
      { s: 'poly', pts: [[-6, -2.6], [-6, 2.5]], c: 'rgba(30,40,50,.5)', line: 0.14, open: true },
      { s: 'poly', pts: [[-9, 3.4], [-4, 2.2], [0, 3.6], [4, 2.8], [8.6, 2], [9.6, 4], [0, 5], [-9.4, 4.8]], c: 'ground', name: 'Drifted sand' },
    ],
  },
  dish: {
    name: 'Relay dish', size: [18, 60, 30],
    shapes: [
      { s: 'ell', p: [2, 3], rx: 10, ry: 5.6, c: 'shade', name: 'Shadow' },
      { s: 'ball', p: [0, 0], r: 9.4, c: '#c3ccd2', line: 0.3 },
      { s: 'ell', p: [0.6, 0.6], rx: 7, ry: 7, c: '#93a1ab', name: 'Bowl' },
      { s: 'ell', p: [1.4, 1.4], rx: 3.6, ry: 3.6, c: '#76848f' },
      { s: 'slab', a: [-5, 5], b: [1, 0], w: 0.7, c: '#46525e' },
      { s: 'slab', a: [6, 4], b: [1, 0], w: 0.7, c: '#46525e' },
      { s: 'ball', p: [1, 0], r: 1.3, c: '#7ff0ff', line: 0.2 },
    ],
  },
  pod: {
    name: 'Drop pod', size: [14, 46, 24],
    shapes: [
      { s: 'ell', p: [2.4, 3.2], rx: 9.6, ry: 6.4, c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-8, -4], [-4, -8], [4, -8], [8, -4], [8, 4], [4, 8], [-4, 8], [-8, 4]], c: '#a9b5bd', line: 0.4, name: 'Shell' },
      { s: 'poly', pts: [[-4.6, -2.4], [-2.4, -4.6], [2.4, -4.6], [4.6, -2.4], [4.6, 2.4], [2.4, 4.6], [-2.4, 4.6], [-4.6, 2.4]], c: '#5f86ad', line: 0.3, name: 'Hatch' },
      { s: 'slab', a: [-1.6, 0], b: [1.6, 0], w: 1, c: '#7ff0ff' },
    ],
  },
  spire: {
    name: 'Rock fins', size: [24, 90, 46],
    shapes: [
      { s: 'poly', pts: [[-7, 2], [6, 7], [10, 5.6], [-2, 0]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-9, 1.6], [-6.4, -5.8], [-4.2, -1], [-3, 2.4]], c: '#8c4630', line: 0.14 },
      { s: 'poly', pts: [[-6.4, -5.8], [-4.2, -1], [-3, 2.4], [-5.4, 1.4]], c: '#6a3026' },
      { s: 'poly', pts: [[-3.4, 3], [-0.6, -9], [2.4, -1.6], [3.4, 3.6]], c: '#a05237', line: 0.14 },
      { s: 'poly', pts: [[-0.6, -9], [2.4, -1.6], [3.4, 3.6], [0.4, 2.8]], c: '#74362a' },
      { s: 'poly', pts: [[3, 3.4], [6, -4], [8.4, 0.6], [9, 4]], c: '#8c4630', line: 0.14 },
      { s: 'poly', pts: [[6, -4], [8.4, 0.6], [9, 4], [6.6, 3.2]], c: '#6a3026' },
    ],
  },
  // old Earth junk: each lies on the map whose intel file it opens (intel.ts, same key)
  toaster: {
    name: 'Toaster', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'poly', pts: [[-8.6, 4], [9, 4], [12.4, 8], [-5, 8]], c: 'shade', name: 'Shadow' },
      { s: 'slab', a: [9, -1.4], b: [11.4, -1.4], w: 2, c: '#23272d', name: 'Lever' },
      { s: 'poly', pts: [[-9, -4.4], [-7.6, -5.8], [7.6, -5.8], [9, -4.4], [9, 4.4], [7.6, 5.8], [-7.6, 5.8], [-9, 4.4]], c: '#b9c4cc', line: 0.5, name: 'Chrome' },
      { s: 'poly', pts: [[-7.4, -5], [7.4, -5], [8.2, -4], [8.2, -2.9], [-8.2, -2.9], [-8.2, -4]], c: '#eef4f7', name: 'Shine' },
      { s: 'slab', a: [-6, -1.5], b: [6, -1.5], w: 2, c: '#1b1e23', name: 'Slot' },
      { s: 'slab', a: [-6, 2.4], b: [6, 2.4], w: 2, c: '#1b1e23', name: 'Slot' },
      { s: 'slab', a: [-5.4, 2.4], b: [4.6, 2.4], w: 1.1, c: '#c98a45', name: 'Toast' },
    ],
  },
  duck: {
    name: 'Rubber duck', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'ell', p: [1.4, 3.4], rx: 9.6, ry: 6.4, c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-6, -3], [-10.4, -1.6], [-10.4, 1.6], [-6, 3]], c: '#f0b81e', line: 0.5, name: 'Tail' },
      { s: 'ell', p: [-1.6, 0], rx: 7.6, ry: 6.2, c: '#ffd02e', line: 0.5, name: 'Body' },
      { s: 'ell', p: [-3, -4], rx: 4, ry: 1.8, c: '#f0b81e', line: 0.35, name: 'Wing' },
      { s: 'ell', p: [-3, 4], rx: 4, ry: 1.8, c: '#e0a312', line: 0.35, name: 'Wing' },
      { s: 'poly', pts: [[7, -2], [11, -1.5], [11, 1.5], [7, 2]], c: '#f27a1d', line: 0.45, name: 'Bill' },
      { s: 'ball', p: [4.4, 0], r: 4.2, c: '#ffdc50', line: 0.5, name: 'Head' },
      { s: 'ball', p: [6.4, -2.4], r: 0.8, c: '#1b1e23' },
      { s: 'ball', p: [6.4, 2.4], r: 0.8, c: '#1b1e23' },
    ],
  },
  cone: {
    name: 'Traffic cone', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'poly', pts: [[-8, 5], [9, 3], [12, 4.6], [-3, 9.6], [-7, 9]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-10, -7], [-7.6, -7.4], [-7.2, 7], [-9.6, 7.4]], c: '#c9481a', line: 0.5, name: 'Foot' },
      { s: 'poly', pts: [[-7.4, -5], [9.6, -1.3], [10.2, 0], [9.6, 1.3], [-7.2, 5]], c: '#ff6a22', line: 0.5, name: 'Cone' },
      { s: 'poly', pts: [[-3.8, -4.2], [0, -3.4], [0, 3.4], [-3.7, 4.2]], c: '#f2f5f6', name: 'Band' },
      { s: 'poly', pts: [[2.8, -2.8], [5.4, -2.2], [5.4, 2.2], [2.8, 2.8]], c: '#f2f5f6', name: 'Band' },
      { s: 'poly', pts: [[-7.2, 2], [10, 0.5], [9.6, 1.3], [-7.2, 5]], c: 'rgba(60,16,20,.28)', name: 'Dark side' },
    ],
  },
  gnome: {
    name: 'Garden gnome', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'poly', pts: [[-4, 5], [5, 5.6], [10, 8.6], [2, 9.6], [-6, 8.6]], c: 'shade', name: 'Shadow' },
      { s: 'ell', p: [-2.6, 8.2], rx: 2.5, ry: 1.5, c: '#4a3024', line: 0.4, name: 'Boot' },
      { s: 'ell', p: [2.6, 8.2], rx: 2.5, ry: 1.5, c: '#4a3024', line: 0.4, name: 'Boot' },
      { s: 'poly', pts: [[-4.4, 0], [4.4, 0], [5.8, 7.4], [-5.8, 7.4]], c: '#2f6fc0', line: 0.5, name: 'Coat' },
      { s: 'slab', a: [-5, 5.2], b: [5, 5.2], w: 1.2, c: '#2a2320', name: 'Belt' },
      { s: 'ball', p: [0, 5.2], r: 0.9, c: '#ffd257' },
      { s: 'ball', p: [0, -1], r: 4, c: '#f0b48c', line: 0.45, name: 'Face' },
      { s: 'poly', pts: [[-4.2, -0.6], [4.2, -0.6], [2.6, 3], [0, 5], [-2.6, 3]], c: '#f4f3ee', line: 0.4, name: 'Beard' },
      { s: 'ball', p: [0, -0.8], r: 1, c: '#e08a66', line: 0.25, name: 'Nose' },
      { s: 'poly', pts: [[-5, -2.2], [0.6, -11], [5, -2.2], [0, -1.2]], c: '#d92a35', line: 0.5, name: 'Cap' },
    ],
  },
}
