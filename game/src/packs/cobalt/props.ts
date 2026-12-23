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
  // ice fields
  shard: {
    name: 'Ice crystals', size: [24, 90, 50], ground: 'alpine',
    shapes: [
      { s: 'poly', pts: [[-7, 3], [7, 7.4], [11, 5.4], [-1, 0]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-8.6, 2], [-9.4, -3], [-6.4, -6.6], [-3.6, 2.6]], c: '#7fd4ec', line: 0.14, name: 'Crystal' },
      { s: 'poly', pts: [[-6.4, -6.6], [-3.6, 2.6], [-5.8, 2.2]], c: '#4a9ccb' },
      { s: 'poly', pts: [[-4.4, 3.2], [-3.2, -6], [0.4, -10], [3, -4.4], [3.4, 3.8]], c: '#a8ecfa', line: 0.14, name: 'Crystal' },
      { s: 'poly', pts: [[0.4, -10], [3, -4.4], [3.4, 3.8], [0.2, 3.4]], c: '#5fb0dc' },
      { s: 'poly', pts: [[2.6, 3.6], [4.6, -3.4], [7.6, -5.6], [9.4, 3.2]], c: '#8fdcf0', line: 0.14, name: 'Crystal' },
      { s: 'poly', pts: [[7.6, -5.6], [9.4, 3.2], [6.8, 3.4]], c: '#4a90c4' },
      { s: 'slab', a: [-1.6, -5.4], b: [-1.8, 1.6], w: 0.5, c: '#ffffff', o: 0.7, name: 'Shine' },
      { s: 'ell', p: [0.4, 3.8], rx: 9.6, ry: 1.3, c: 'snow', name: 'Drift' },
    ],
  },
  pipe: {
    name: 'Frozen pipeline', size: [60, 200, 130], long: true,
    shapes: [
      { s: 'bar', a: [-10, 0.75], b: [10, 0.75], w: 0.9, c: 'shade', name: 'Shadow' },
      { s: 'bar', a: [-10, 0], b: [10, 0], w: 1.1, c: '#4c5c70', name: 'Pipe' },
      { s: 'bar', a: [-10, -0.24], b: [10, -0.24], w: 0.34, c: '#9db4c8', name: 'Lit top' },
      { s: 'bar', a: [-7.6, 0], b: [-7, 0], w: 1.6, c: '#2f8fd0', name: 'Collar' },
      { s: 'bar', a: [-0.3, 0], b: [0.3, 0], w: 1.6, c: '#2f8fd0', name: 'Collar' },
      { s: 'bar', a: [7, 0], b: [7.6, 0], w: 1.6, c: '#2f8fd0', name: 'Collar' },
      { s: 'poly', pts: [[-5.4, -0.6], [-2.2, -0.6], [-2.6, 0.2], [-3.4, 0], [-4, 0.5], [-4.8, 0]], c: '#e6f8ff', o: 0.9, name: 'Frost' },
      { s: 'poly', pts: [[2.4, -0.6], [5.6, -0.6], [5, 0.3], [4.2, 0], [3.4, 0.4]], c: '#e6f8ff', o: 0.9, name: 'Frost' },
    ],
  },
  drill: {
    name: 'Ice drill', size: [20, 60, 36],
    shapes: [
      { s: 'ell', p: [2, 3], rx: 10, ry: 7, c: 'shade', name: 'Shadow' },
      { s: 'ball', p: [0, 0], r: 8.6, c: '#8fa3b5', line: 0.4, name: 'Collar' },
      { s: 'ball', p: [0, 0], r: 6, c: '#12304a', line: 0.3, name: 'Bore' },
      { s: 'ball', p: [0, 0], r: 3.6, c: '#0a1a2c' },
      { s: 'slab', a: [-8, -5.6], b: [0, 0], w: 1.3, c: '#d4e0ea' }, { s: 'slab', a: [8, -5.6], b: [0, 0], w: 1.3, c: '#d4e0ea' }, { s: 'slab', a: [0, 9], b: [0, 0], w: 1.3, c: '#a9bac8' },
      { s: 'ball', p: [0, 0], r: 1.9, c: '#48c8ff', line: 0.3, name: 'Light' },
    ],
  },
  // glowing jungle
  fungus: {
    name: 'Giant fungus', size: [24, 90, 54], ground: 'swamp',
    shapes: [
      { s: 'ell', p: [2.4, 3.4], rx: 10, ry: 6.6, c: 'shade', name: 'Shadow' },
      { s: 'ell', p: [0, 0], rx: 11, ry: 10, c: '#38f0d0', o: 0.13, name: 'Glow' },
      { s: 'ball', p: [-1.6, -1.6], r: 6.8, c: '#7b2f8e', line: 0.24, name: 'Cap' },
      { s: 'ball', p: [-2.4, -2.4], r: 5, c: '#a548b4' },
      { s: 'ball', p: [-3.2, -3.2], r: 2.6, c: '#d07ad8' },
      { s: 'ball', p: [-5.4, 0.4], r: 0.8, c: '#6affea' }, { s: 'ball', p: [-1.4, 2.6], r: 0.9, c: '#6affea' }, { s: 'ball', p: [2.6, 0], r: 0.8, c: '#6affea' }, { s: 'ball', p: [1.2, -4.4], r: 0.7, c: '#6affea' }, { s: 'ball', p: [-1.2, -1], r: 0.7, c: '#6affea' },
      { s: 'ball', p: [6, 3.4], r: 3.6, c: '#1f8f8a', line: 0.2, name: 'Small cap' },
      { s: 'ball', p: [5.4, 2.8], r: 2.2, c: '#37c4b4' }, { s: 'ball', p: [5, 2.4], r: 0.8, c: '#a8fff0' },
      { s: 'ball', p: [-6.6, 5.8], r: 2.4, c: '#b2417e', line: 0.2, name: 'Small cap' }, { s: 'ball', p: [-7, 5.4], r: 1.2, c: '#f08cc0' },
    ],
  },
  glowpool: {
    name: 'Glowing pool', size: [24, 80, 50],
    shapes: [
      { s: 'ell', p: [0, 0], rx: 10, ry: 6.4, c: '#38f0d0', o: 0.18, name: 'Glow' },
      { s: 'ell', p: [0, 0], rx: 8.4, ry: 5, c: '#0f5c62', line: 0.2, name: 'Pool' },
      { s: 'ell', p: [-0.6, -0.4], rx: 6.4, ry: 3.6, c: '#17a294' },
      { s: 'ell', p: [-1.4, -0.8], rx: 3.8, ry: 1.9, c: '#5cf5dc', o: 0.85 },
      { s: 'ball', p: [4.6, 1.4], r: 0.6, c: '#c8fff4' }, { s: 'ball', p: [-5.4, 1.8], r: 0.5, c: '#c8fff4' }, { s: 'ball', p: [2, -2.8], r: 0.4, c: '#c8fff4' },
    ],
  },
  // colony city
  dome: {
    name: 'Colony dome', size: [40, 120, 80], ground: 'urban',
    shapes: [
      { s: 'ell', p: [2, 2.6], rx: 10, ry: 9.4, c: 'shade', name: 'Shadow' },
      { s: 'ball', p: [0, 0], r: 9.4, c: '#73879b', line: 0.18, name: 'Rim' },
      { s: 'ball', p: [0, 0], r: 8.2, c: '#24507e', name: 'Glass' },
      { s: 'ell', p: [-1.2, -1.4], rx: 6, ry: 5.4, c: '#3d7cb4' },
      { s: 'ell', p: [-2.6, -3.2], rx: 2.8, ry: 1.7, rot: -30, c: '#b8e6ff', o: 0.8, name: 'Shine' },
      { s: 'ell', p: [0, 0], rx: 8.2, ry: 3, c: '#a9c4da', line: 0.2, open: true }, { s: 'ell', p: [0, 0], rx: 3, ry: 8.2, c: '#a9c4da', line: 0.2, open: true },
      { s: 'ball', p: [0, 0], r: 8.2, c: 'rgba(0,0,0,0)', line: 0.3 },
      { s: 'ball', p: [3.4, 3.2], r: 0.6, c: '#ffd98a' }, { s: 'ball', p: [1.8, 4.6], r: 0.5, c: '#ffd98a' }, { s: 'ball', p: [4.8, 1.2], r: 0.5, c: '#ffd98a' },
    ],
  },
  pad: {
    name: 'Launch pad', size: [30, 90, 60],
    shapes: [
      { s: 'poly', pts: [[-4, -9.6], [4, -9.6], [9.6, -4], [9.6, 4], [4, 9.6], [-4, 9.6], [-9.6, 4], [-9.6, -4]], c: '#4a5a6e', line: 0.2, name: 'Plate' },
      { s: 'ell', p: [0, 0], rx: 6.8, ry: 6.8, c: '#ffc23c', line: 0.6, open: true, name: 'Ring' },
      { s: 'bar', a: [-2.4, -3.4], b: [-2.4, 3.4], w: 1.1, c: '#e8f0f6' }, { s: 'bar', a: [2.4, -3.4], b: [2.4, 3.4], w: 1.1, c: '#e8f0f6' }, { s: 'bar', a: [-2.4, 0], b: [2.4, 0], w: 1.1, c: '#e8f0f6' },
      { s: 'ball', p: [-7.8, -5.4], r: 0.6, c: '#58d8ff' }, { s: 'ball', p: [7.8, -5.4], r: 0.6, c: '#58d8ff' }, { s: 'ball', p: [-7.8, 5.4], r: 0.6, c: '#58d8ff' }, { s: 'ball', p: [7.8, 5.4], r: 0.6, c: '#58d8ff' },
    ],
  },
  lamp: {
    name: 'Street lamp', size: [14, 50, 24],
    shapes: [
      { s: 'ball', p: [0, 0], r: 10, c: '#7fdcff', o: 0.12, name: 'Glow' }, { s: 'ball', p: [0, 0], r: 6, c: '#a8ecff', o: 0.18 },
      { s: 'ball', p: [0, 0], r: 2.4, c: '#33475c', line: 0.4, name: 'Post' }, { s: 'ball', p: [0, 0], r: 1.4, c: '#e8fbff' },
    ],
  },
  core: {
    name: 'The Core', size: [60, 180, 120],
    shapes: [
      { s: 'ell', p: [1.4, 1.8], rx: 10, ry: 9.8, c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-4.2, -9.8], [4.2, -9.8], [9.8, -4.2], [9.8, 4.2], [4.2, 9.8], [-4.2, 9.8], [-9.8, 4.2], [-9.8, -4.2]], c: '#1b1d26', line: 0.16, name: 'Base' },
      { s: 'poly', pts: [[-3.2, -7.6], [3.2, -7.6], [7.6, -3.2], [7.6, 3.2], [3.2, 7.6], [-3.2, 7.6], [-7.6, 3.2], [-7.6, -3.2]], c: '#30323f', line: 0.12 },
      { s: 'slab', a: [-9, 0], b: [-5.4, 0], w: 0.5, c: '#ff3a2e' }, { s: 'slab', a: [9, 0], b: [5.4, 0], w: 0.5, c: '#ff3a2e' }, { s: 'slab', a: [0, -9], b: [0, -5.4], w: 0.5, c: '#ff3a2e' }, { s: 'slab', a: [0, 9], b: [0, 5.4], w: 0.5, c: '#ff3a2e' },
      { s: 'ball', p: [0, 0], r: 5, c: '#ff3a2e', o: 0.25, name: 'Glow' }, { s: 'ball', p: [0, 0], r: 3.8, c: '#5c0f12', line: 0.2 }, { s: 'ball', p: [0, 0], r: 2.4, c: '#ff4a34' }, { s: 'ball', p: [-0.6, -0.6], r: 1, c: '#ffd0b8' },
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
  plunger: {
    name: 'Plunger', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'slab', a: [-6, 2.6], b: [10.6, 2.6], w: 1.8, c: 'shade', name: 'Shadow' }, { s: 'ell', p: [-5, 2.4], rx: 5, ry: 6, c: 'shade' },
      { s: 'slab', a: [-4, 0], b: [10, 0], w: 2, c: '#d9a55e', name: 'Handle' }, { s: 'slab', a: [-4, -0.5], b: [9.8, -0.5], w: 0.6, c: '#f4cd92' },
      { s: 'poly', pts: [[-2.4, -2], [-5.4, -5.8], [-9.6, -6.4], [-10.4, 0], [-9.6, 6.4], [-5.4, 5.8], [-2.4, 2]], c: '#c23a2c', line: 0.5, name: 'Cup' },
      { s: 'poly', pts: [[-3, -1.8], [-5.8, -4.6], [-8.4, -5], [-8.8, -2.6]], c: '#ea6a56', name: 'Shine' },
      { s: 'ell', p: [-9.8, 0], rx: 1.2, ry: 6.2, c: '#7c1f18', line: 0.35 },
    ],
  },
  hairdryer: {
    name: 'Hair dryer', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'ell', p: [1, 2.6], rx: 9.6, ry: 4.4, c: 'shade', name: 'Shadow' }, { s: 'slab', a: [-3.6, 5], b: [-1, 11], w: 3.4, c: 'shade' },
      { s: 'slab', a: [-4.6, 2], b: [-2.6, 9.4], w: 3.4, c: '#d43f86', name: 'Handle' }, { s: 'slab', a: [-4, 5], b: [-3.6, 6.4], w: 1.3, c: '#2b2e36', name: 'Switch' },
      { s: 'poly', pts: [[-1, -4.4], [9.4, -2.8], [9.4, 2.4], [-1, 4]], c: '#f05a9e', line: 0.45, name: 'Barrel' }, { s: 'bar', a: [9.2, -3], b: [9.2, 2.6], w: 1.4, c: '#2b2e36', name: 'Nozzle' },
      { s: 'ball', p: [-4, -0.4], r: 5.4, c: '#f05a9e', line: 0.45, name: 'Fan case' }, { s: 'ball', p: [-4, -0.4], r: 3.2, c: '#2b2e36', line: 0.3, name: 'Grille' }, { s: 'ell', p: [1.6, -2.6], rx: 4.4, ry: 0.7, rot: 8, c: '#ffc0dc' },
    ],
  },
  whisk: {
    name: 'Whisk', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'slab', a: [-9, 2.4], b: [0, 2.4], w: 2, c: 'shade', name: 'Shadow' }, { s: 'ell', p: [5.4, 2.4], rx: 5, ry: 3.6, c: 'shade' },
      { s: 'ell', p: [5, 0], rx: 5.6, ry: 4.4, c: '#33414e', line: 0.6, open: true, name: 'Wire' }, { s: 'ell', p: [5, 0], rx: 5.6, ry: 4.4, c: '#dfe9ef', line: 0.34, open: true }, { s: 'ell', p: [5, 0], rx: 5.4, ry: 2.6, c: '#dfe9ef', line: 0.4, open: true }, { s: 'ell', p: [5, 0], rx: 5.2, ry: 0.9, c: '#dfe9ef', line: 0.4, open: true },
      { s: 'slab', a: [-9.4, 0], b: [-1, 0], w: 2.4, c: '#8b98a3', name: 'Handle' }, { s: 'slab', a: [-9.2, -0.5], b: [-1.2, -0.5], w: 0.7, c: '#f0f6fa' }, { s: 'ball', p: [-9.8, 0], r: 0.7, c: '#1b1e23' },
    ],
  },
  skate: {
    name: 'Roller skate', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'poly', pts: [[-7, 6], [9, 6], [11, 9], [-5, 9]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-7.6, -9], [-1, -9], [-0.4, -3], [6.6, -1.4], [9, 1.2], [9, 4], [-7.8, 4]], c: '#f4f1e8', line: 0.5, name: 'Boot' },
      { s: 'poly', pts: [[-7.6, -9], [-1, -9], [-0.8, -7], [-7.6, -7]], c: '#e0457b', name: 'Cuff' }, { s: 'poly', pts: [[6, -1.6], [9, 1.2], [9, 4], [5.4, 4]], c: '#e0457b', name: 'Toe' },
      { s: 'slab', a: [-0.2, -5.6], b: [-2.8, -5], w: 0.6, c: '#e0457b' }, { s: 'slab', a: [0, -3.4], b: [-2.6, -2.6], w: 0.6, c: '#e0457b' }, { s: 'slab', a: [3, -2.4], b: [1.8, -0.4], w: 0.6, c: '#e0457b' },
      { s: 'bar', a: [-8, 4.6], b: [9, 4.6], w: 1.4, c: '#4a5560', name: 'Plate' },
      { s: 'ball', p: [-5.4, 7], r: 2.3, c: '#ffb43a', line: 0.5, name: 'Wheel' }, { s: 'ball', p: [6, 7], r: 2.3, c: '#ffb43a', line: 0.5, name: 'Wheel' }, { s: 'ball', p: [-5.4, 7], r: 0.7, c: '#4a5560' }, { s: 'ball', p: [6, 7], r: 0.7, c: '#4a5560' },
    ],
  },
  lavalamp: {
    name: 'Lava lamp', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'ell', p: [1, 3], rx: 10.4, ry: 3.6, c: 'shade', name: 'Shadow' }, { s: 'ell', p: [-1, 0], rx: 9, ry: 5.6, c: '#ff8a3a', o: 0.22, name: 'Glow' },
      { s: 'poly', pts: [[10, -3.4], [5.6, -1.9], [5.6, 1.9], [10, 3.4]], c: '#c8d0d6', line: 0.45, name: 'Base' },
      { s: 'poly', pts: [[5.6, -2.6], [0, -3.8], [-7, -1.8], [-7, 1.8], [0, 3.8], [5.6, 2.6]], c: '#7a2fc0', line: 0.45, name: 'Glass' },
      { s: 'ell', p: [2.6, 0.4], rx: 2.2, ry: 1.8, c: '#ff7a2e' }, { s: 'ell', p: [-1.6, -0.8], rx: 1.5, ry: 1.3, c: '#ff9a4a' }, { s: 'ball', p: [-4.6, 0.4], r: 0.9, c: '#ffb870' },
      { s: 'poly', pts: [[-7, -1.8], [-10, -1.1], [-10, 1.1], [-7, 1.8]], c: '#c8d0d6', line: 0.45, name: 'Cap' },
    ],
  },
  bowlingpin: {
    name: 'Bowling pin', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'ell', p: [1.4, 3.2], rx: 10, ry: 3.8, c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[10, -2.2], [6.4, -4], [2, -4.2], [-2.4, -1.9], [-5, -1.7], [-5, 1.7], [-2.4, 1.9], [2, 4.2], [6.4, 4], [10, 2.2]], c: '#f7f4ea', line: 0.5, name: 'Body' },
      { s: 'ell', p: [-6.8, 0], rx: 3, ry: 2.7, c: '#f7f4ea', line: 0.5, name: 'Head' }, { s: 'poly', pts: [[-5.4, -1.6], [-2.6, -1.7], [-2.6, 1.7], [-5.4, 1.6]], c: '#f7f4ea' },
      { s: 'bar', a: [-4.4, -1.7], b: [-4.4, 1.7], w: 0.7, c: '#d8342c', name: 'Stripe' }, { s: 'bar', a: [-3, -1.7], b: [-3, 1.7], w: 0.7, c: '#d8342c', name: 'Stripe' }, { s: 'ell', p: [4, -2.4], rx: 4, ry: 0.7, c: '#ffffff' },
    ],
  },
  deskfan: {
    name: 'Desk fan', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'ell', p: [1.6, 3], rx: 9.6, ry: 8.6, c: 'shade', name: 'Shadow' }, { s: 'slab', a: [0, 4], b: [0, 9.4], w: 2.2, c: '#3d8f86' }, { s: 'ell', p: [0, 9.6], rx: 5.6, ry: 2.2, c: '#56b8ac', line: 0.45, name: 'Foot' },
      { s: 'ball', p: [0, -1.4], r: 8.4, c: '#2b3a44', line: 0.5, name: 'Cage' },
      { s: 'ell', p: [0, -5], rx: 2.4, ry: 3.4, rot: 14, c: '#8fe4d8', name: 'Blade' }, { s: 'ell', p: [3.4, 0.6], rx: 3.4, ry: 2.3, rot: 40, c: '#8fe4d8', name: 'Blade' }, { s: 'ell', p: [-3.2, 0.8], rx: 3.4, ry: 2.3, rot: -20, c: '#8fe4d8', name: 'Blade' },
      { s: 'ell', p: [0, -1.4], rx: 8.4, ry: 8.4, c: '#dfe9ec', line: 0.6, open: true }, { s: 'ell', p: [0, -1.4], rx: 5.4, ry: 5.4, c: '#dfe9ec', line: 0.3, open: true },
      { s: 'slab', a: [-8, -1.4], b: [8, -1.4], w: 0.3, c: '#dfe9ec' }, { s: 'slab', a: [0, -9.6], b: [0, 6.6], w: 0.3, c: '#dfe9ec' }, { s: 'ball', p: [0, -1.4], r: 1.7, c: '#e8574a', line: 0.3, name: 'Hub' },
    ],
  },
  umbrella: {
    name: 'Umbrella', size: [14, 44, 24], note: 'intel',
    shapes: [
      { s: 'ball', p: [1.6, 2.4], r: 9.4, c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[0, -10], [7, -7], [10, 0], [7, 7], [0, 10], [-7, 7], [-10, 0], [-7, -7]], c: '#e23b46', line: 0.45, name: 'Canopy' },
      { s: 'poly', pts: [[0, 0], [0, -10], [7, -7]], c: '#f8f3e6' }, { s: 'poly', pts: [[0, 0], [10, 0], [7, 7]], c: '#f8f3e6' }, { s: 'poly', pts: [[0, 0], [0, 10], [-7, 7]], c: '#f8f3e6' }, { s: 'poly', pts: [[0, 0], [-10, 0], [-7, -7]], c: '#f8f3e6' },
      { s: 'poly', pts: [[0, 0], [10, 0], [7, 7], [0, 10], [-7, 7]], c: 'rgba(40,10,30,.16)' }, { s: 'ball', p: [0, 0], r: 0.9, c: '#2b2e36' },
    ],
  },
  hydrant: {
    name: 'Fire hydrant', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'poly', pts: [[-4, 9], [4, 9], [11, 5], [11, -1], [4, 0]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-5.4, 7.4], [5.4, 7.4], [5.4, 9.6], [-5.4, 9.6]], c: '#b3241c', line: 0.45, name: 'Foot' },
      { s: 'poly', pts: [[-7.8, -1.6], [7.8, -1.6], [7.8, 1.8], [-7.8, 1.8]], c: '#f0b429', line: 0.45, name: 'Side caps' },
      { s: 'poly', pts: [[-4, -4.6], [4, -4.6], [4, 7.4], [-4, 7.4]], c: '#de3a2e', line: 0.45, name: 'Barrel' }, { s: 'bar', a: [-2.6, -4], b: [-2.6, 7], w: 1, c: '#ff7a68' },
      { s: 'ball', p: [0, 1], r: 2.6, c: '#f0b429', line: 0.45, name: 'Front cap' }, { s: 'ball', p: [0, 1], r: 0.9, c: '#8a5a10' },
      { s: 'poly', pts: [[-5, -4.6], [-3.4, -7.6], [3.4, -7.6], [5, -4.6]], c: '#de3a2e', line: 0.45, name: 'Bonnet' }, { s: 'box', p: [-1.1, -9.6], w: 2.2, h: 2.2, c: '#f0b429', line: 0.4 },
    ],
  },
  cart: {
    name: 'Shopping cart', size: [14, 44, 24], note: 'intel',
    shapes: [
      { s: 'poly', pts: [[-6, 5], [10, 4], [12, 8], [-4, 9]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-6, -5.6], [9.6, -4.2], [9.6, 4.2], [-6, 5.6]], c: '#27313c', line: 0.5, name: 'Basket' }, { s: 'poly', pts: [[-6, -5.6], [9.6, -4.2], [9.6, 4.2], [-6, 5.6]], c: '#d6e0e8', line: 0.6, open: true },
      ...[-3, 0, 3, 6].map(x => ({ s: 'slab', a: [x, -5.1], b: [x, 5.1], w: 0.4, c: '#aebcc8' }) as GearShape), ...[-2.6, 0, 2.6].map(y => ({ s: 'slab', a: [-6, y], b: [9.6, y], w: 0.4, c: '#aebcc8' }) as GearShape),
      { s: 'slab', a: [-6, -5.6], b: [-9.6, -5], w: 0.7, c: '#aebcc8' }, { s: 'slab', a: [-6, 5.6], b: [-9.6, 5], w: 0.7, c: '#aebcc8' }, { s: 'slab', a: [-9.6, -5], b: [-9.6, 5], w: 1.5, c: '#e23b46', name: 'Handle' },
      { s: 'ball', p: [-5, 6.8], r: 1.1, c: '#1b1e23' }, { s: 'ball', p: [8.8, 5.6], r: 1.1, c: '#1b1e23' }, { s: 'ball', p: [-5, -6.8], r: 1.1, c: '#1b1e23' }, { s: 'ball', p: [8.8, -5.6], r: 1.1, c: '#1b1e23' },
    ],
  },
  gamepad: {
    name: 'Game controller', size: [14, 40, 22], note: 'intel',
    shapes: [
      { s: 'ell', p: [1.4, 3], rx: 10.4, ry: 6, c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-6.4, -5], [6.4, -5], [9.4, -2.4], [10.4, 5], [8.2, 6.6], [4.4, 2.8], [-4.4, 2.8], [-8.2, 6.6], [-10.4, 5], [-9.4, -2.4]], c: '#8f96a8', line: 0.5, name: 'Body' }, { s: 'poly', pts: [[-6.2, -4.4], [6.2, -4.4], [8, -2.8], [-8, -2.8]], c: '#b8bfd0' },
      { s: 'bar', a: [-7.6, -1], b: [-3.4, -1], w: 1.5, c: '#23262e' }, { s: 'bar', a: [-5.5, -3.1], b: [-5.5, 1.1], w: 1.5, c: '#23262e' },
      { s: 'ball', p: [5.5, -2.8], r: 0.95, c: '#4fd06a' }, { s: 'ball', p: [5.5, 0.8], r: 0.95, c: '#3f8cf0' }, { s: 'ball', p: [3.7, -1], r: 0.95, c: '#f0c03a' }, { s: 'ball', p: [7.3, -1], r: 0.95, c: '#e84a4a' },
      { s: 'slab', a: [-1.4, -1.8], b: [-0.6, -1.8], w: 0.8, c: '#23262e' }, { s: 'slab', a: [0.8, -1.8], b: [1.6, -1.8], w: 0.8, c: '#23262e' },
    ],
  },
  discoball: {
    name: 'Disco ball', size: [14, 44, 24], note: 'intel',
    shapes: [
      { s: 'ell', p: [2, 3.4], rx: 9, ry: 7, c: 'shade', name: 'Shadow' }, { s: 'ball', p: [0, 0], r: 8.6, c: '#6f7f94', line: 0.5, name: 'Ball' },
      ...[-6, -3, 0, 3, 6].flatMap((y, j) => [-6, -3, 0, 3, 6].filter(x => Math.hypot(x, y) < 7.6).map((x, i) => ({ s: 'box', p: [x - 1.2, y - 1.2], w: 2.4, h: 2.4, c: ['#dff4ff', '#8fb4d8', '#ff9ad4', '#a8c4dc', '#8af0ff', '#fff0b0', '#5f7690'][(i * 3 + j * 5) % 7] }) as GearShape)),
      { s: 'ball', p: [-3, -3.4], r: 1.4, c: '#ffffff', o: 0.9 }, { s: 'slab', a: [-3, -7], b: [-3, 0.2], w: 0.4, c: '#ffffff', o: 0.8 }, { s: 'slab', a: [-6.6, -3.4], b: [0.6, -3.4], w: 0.4, c: '#ffffff', o: 0.8 },
      { s: 'ball', p: [0, -9.2], r: 1.1, c: '#39424e', line: 0.3, name: 'Loop' },
    ],
  },
}
