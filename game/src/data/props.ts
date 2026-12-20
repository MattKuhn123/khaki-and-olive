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
import type { GearShape } from './gear'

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
  cap: {
    name: 'Bottle cap', size: [16, 60, 30], ground: 'desert', note: 'A small relic: a bottle cap half sunk in the sand, like a bunker hatch. Best on desert.',
    shapes: [
      { s: 'poly', pts: [[11.6, 1], [11.4, 0.86], [10.82, 0.47], [9.88, 0.65], [8.61, 1.13], [7.07, 0.72], [5.3, 0.13], [3.39, 0.96], [1.4, 0.1], [-0.59, 0.25], [-2.5, 0.01], [-4.27, 0.26], [-5.81, 0.34], [-7.08, 0.63], [-8.02, 0.2], [-8.6, 0.14], [-8.8, 0.27], [-8.6, 0.01], [-8.02, -1.9], [-7.08, -3.67], [-5.81, -5.21], [-4.27, -6.48], [-2.5, -7.42], [-0.59, -8], [1.4, -8.2], [3.39, -8], [5.3, -7.42], [7.07, -6.48], [8.61, -5.21], [9.88, -3.67], [10.82, -1.9], [11.4, 0.01]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[10, 0], [9.2, 0.88], [9.56, 0.73], [8.38, 1.22], [8.26, 1.18], [6.82, 0.6], [6.23, 0.32], [4.65, 0.2], [3.65, 1.01], [2.07, 0.37], [0.75, 0.02], [-0.69, 0.29], [-2.23, 0.03], [-3.4, 0.5], [-5, 0.05], [-5.8, 0.34], [-7.33, 0.58], [-7.68, 0.39], [-9.01, 0.41], [-8.89, 0.33], [-9.89, 0.64], [-9.3, 0], [-9.89, -1.49], [-8.89, -2.74], [-9.01, -4.34], [-7.68, -5.24], [-7.33, -6.8], [-5.8, -7.27], [-5, -8.66], [-3.4, -8.66], [-2.23, -9.75], [-0.69, -9.27], [0.75, -9.97], [2.07, -9.07], [3.65, -9.31], [4.65, -8.05], [6.23, -7.82], [6.82, -6.33], [8.26, -5.63], [8.38, -4.04], [9.56, -2.95], [9.2, -1.39]], c: '#8d9096', line: 0.1, name: 'Crimped rim' },
      { s: 'poly', pts: [[8, 0], [7.85, 1.02], [7.39, 0.85], [6.65, 0.52], [5.66, 0.17], [4.44, 0.36], [3.06, 0.8], [1.56, 0.17], [0, 0], [-1.56, 0.34], [-3.06, 0.32], [-4.44, 0.17], [-5.66, 0.29], [-6.65, 0.54], [-7.39, 0.55], [-7.85, 0.3], [-8, 0], [-7.85, -1.56], [-7.39, -3.06], [-6.65, -4.44], [-5.66, -5.66], [-4.44, -6.65], [-3.06, -7.39], [-1.56, -7.85], [0, -8], [1.56, -7.85], [3.06, -7.39], [4.44, -6.65], [5.66, -5.66], [6.65, -4.44], [7.39, -3.06], [7.85, -1.56]], c: '#9b4a3b', line: 0.16, name: 'Faded red lid' },
      { s: 'poly', pts: [[2.8, -2.2], [2.63, -0.91], [2.13, 0.3], [1.34, 0.08], [0.3, 0.01], [-0.91, 0.38], [-2.2, 0.04], [-3.49, 0.55], [-4.7, 0.03], [-5.74, 0.32], [-6.53, 0.3], [-7.03, -0.91], [-7.2, -2.2], [-7.03, -3.49], [-6.53, -4.7], [-5.74, -5.74], [-4.7, -6.53], [-3.49, -7.03], [-2.2, -7.2], [-0.91, -7.03], [0.3, -6.53], [1.34, -5.74], [2.13, -4.7], [2.63, -3.49]], c: 'rgba(255,225,200,.22)', name: 'Dull shine' },
      { s: 'ell', p: [0, 0], rx: 5.2, ry: 5.2, c: 'rgba(40,20,16,.35)', open: true, line: 0.1, a0: 180, a1: 360, name: 'Hatch ring' },
      { s: 'poly', pts: [[-12, 0.35], [-10.8, 0.11], [-9.6, 0.81], [-8.4, 0], [-7.2, 0.65], [-6, 0.41], [-4.8, -0.02], [-3.6, 0.61], [-2.4, -0.05], [-1.2, 0.51], [0, 0], [1.2, 0.03], [2.4, 0.49], [3.6, 1.06], [4.8, 0.07], [6, 0.21], [7.2, 0.78], [8.4, 1.23], [9.6, 0.71], [10.8, 0.46], [12, 1.27], [12, 2.27], [10.8, 1.46], [9.6, 1.71], [8.4, 2.23], [7.2, 1.78], [6, 1.21], [4.8, 1.07], [3.6, 2.06], [2.4, 1.49], [1.2, 1.03], [0, 1], [-1.2, 1.51], [-2.4, 0.95], [-3.6, 1.61], [-4.8, 0.98], [-6, 1.41], [-7.2, 1.65], [-8.4, 1], [-9.6, 1.81], [-10.8, 1.11], [-12, 1.35]], c: 'rgba(110,86,50,.3)', name: 'Sand lip shadow' },
      { s: 'poly', pts: [[-12, 0.35], [-10.8, 0.11], [-9.6, 0.81], [-8.4, 0], [-7.2, 0.65], [-6, 0.41], [-4.8, -0.02], [-3.6, 0.61], [-2.4, -0.05], [-1.2, 0.51], [0, 0], [1.2, 0.03], [2.4, 0.49], [3.6, 1.06], [4.8, 0.07], [6, 0.21], [7.2, 0.78], [8.4, 1.23], [9.6, 0.71], [10.8, 0.46], [12, 1.27]], c: 'rgba(110,86,50,.55)', open: true, line: 0.16, name: 'Sand lip' },
    ],
  },
  button: {
    name: 'Shirt button', size: [14, 60, 26], ground: 'swamp', note: 'A small relic: a shirt button in the reeds, like a drain cover. Best on swamp.',
    shapes: [
      { s: 'ball', p: [1.4, 2], r: 10.2, c: 'shade', o: 1.15, name: 'Shadow' },
      { s: 'ball', p: [0, 0], r: 10, c: '#c4bda7', line: 0.12, name: 'Button' },
      { s: 'ell', p: [0, 0], rx: 7.2, ry: 7.2, c: 'rgba(120,110,84,.7)', open: true, line: 1.2, name: 'Raised rim' },
      { s: 'ball', p: [-3, -3], r: 4, c: 'rgba(255,255,255,.3)', name: 'Shine' },
      { s: 'ball', p: [-2, -2], r: 1, c: '#2d3a33', name: 'Hole 1' },
      { s: 'ball', p: [2, -2], r: 1, c: '#2d3a33', name: 'Hole 2' },
      { s: 'ball', p: [-2, 2], r: 1, c: '#2d3a33', name: 'Hole 3' },
      { s: 'ball', p: [2, 2], r: 1, c: '#2d3a33', name: 'Hole 4' },
      { s: 'bar', a: [-2, -2], b: [2, 2], w: 0.12, c: '#6b6f5a', name: 'Stitch' },
      { s: 'bar', a: [2, -2], b: [-2, 2], w: 0.12, c: '#6b6f5a', name: 'Stitch' },
      { s: 'ell', p: [0, 0], rx: 11.8, ry: 11.8, c: 'pools', open: true, line: 2.5, name: 'Mud ring' },
      { s: 'bar', a: [14.16, 4.27], b: [13.35, 1.14], w: 0.4, c: 'reeds', name: 'Reed 1' },
      { s: 'bar', a: [-2.76, 10.88], b: [-1.89, 7.09], w: 0.4, c: 'reeds', name: 'Reed 2' },
      { s: 'bar', a: [8.89, 8.12], b: [8.6, 4.61], w: 0.4, c: 'reeds', name: 'Reed 3' },
      { s: 'bar', a: [4.6, -10.43], b: [4.74, -12.09], w: 0.4, c: 'reeds', name: 'Reed 4' },
      { s: 'bar', a: [-11.93, -6.72], b: [-10.14, -8.75], w: 0.4, c: 'reeds', name: 'Reed 5' },
      { s: 'bar', a: [-9.21, 9.51], b: [-7.69, 5.86], w: 0.4, c: 'reeds', name: 'Reed 6' },
      { s: 'bar', a: [9.97, 4.15], b: [9.57, 1.04], w: 0.4, c: 'reeds', name: 'Reed 7' },
      { s: 'bar', a: [3.8, 13.37], b: [4.02, 9.34], w: 0.4, c: 'reeds', name: 'Reed 8' },
      { s: 'bar', a: [-10.84, 5.3], b: [-9.16, 2.07], w: 0.4, c: 'reeds', name: 'Reed 9' },
      { s: 'bar', a: [-10.97, -6.54], b: [-9.27, -8.58], w: 0.4, c: 'reeds', name: 'Reed 10' },
      { s: 'bar', a: [-4.45, 13.77], b: [-3.41, 9.69], w: 0.4, c: 'reeds', name: 'Reed 11' },
      { s: 'bar', a: [-3.69, -11.12], b: [-2.72, -12.71], w: 0.4, c: 'reeds', name: 'Reed 12' },
    ],
  },
  match: {
    name: 'Burnt match', size: [30, 160, 70], ground: 'alpine', long: true, note: 'A small relic: a burnt match on a ridge, like a charred log. Best on alpine.',
    shapes: [
      { s: 'ell', p: [0.6, 1.8], rx: 10, ry: 1.7, c: 'rgba(40,36,30,.3)', name: 'Shadow' },
      { s: 'box', p: [-10, -1], w: 18.6, h: 2, c: '#2b2622', name: 'Stick' },
      { s: 'box', p: [-10, -1], w: 18.04, h: 0.44, c: '#3d3a37', name: 'Lighter top edge' },
      { s: 'bar', a: [-7.5, -0.57], b: [-6.3, 0.6], w: 0.1, c: '#5a5046', name: 'Crack 1' },
      { s: 'bar', a: [-4.7, -0.59], b: [-3.5, 0.6], w: 0.1, c: '#5a5046', name: 'Crack 2' },
      { s: 'bar', a: [-1.9, -0.45], b: [-0.7, 0.6], w: 0.1, c: '#5a5046', name: 'Crack 3' },
      { s: 'bar', a: [0.9, -0.51], b: [2.1, 0.6], w: 0.1, c: '#5a5046', name: 'Crack 4' },
      { s: 'bar', a: [3.7, -0.68], b: [4.9, 0.6], w: 0.1, c: '#5a5046', name: 'Crack 5' },
      { s: 'bar', a: [6.5, -0.41], b: [7.7, 0.6], w: 0.1, c: '#5a5046', name: 'Crack 6' },
      { s: 'ell', p: [8.6, 0], rx: 1.4, ry: 1.56, c: '#1c1816', name: 'Head' },
      { s: 'ell', p: [8.88, -0.2], rx: 0.77, ry: 0.9, c: '#4d2a22', name: 'Head glow' },
      { s: 'box', p: [-9, -1.2], w: 5, h: 0.4, c: 'rgba(255,255,255,.55)', name: 'Ash' },
      { s: 'ell', p: [-8.11, -1.1], rx: 1.2, ry: 0.4, c: 'snowfall', name: 'Snow 1' },
      { s: 'ell', p: [-3.31, -1.1], rx: 1.2, ry: 0.4, c: 'snowfall', name: 'Snow 2' },
      { s: 'ell', p: [2.11, -1.1], rx: 1.2, ry: 0.4, c: 'snowfall', name: 'Snow 3' },
      { s: 'ell', p: [-7.57, -1.1], rx: 1.2, ry: 0.4, c: 'snowfall', name: 'Snow 4' },
      { s: 'ell', p: [-2.18, -1.1], rx: 1.2, ry: 0.4, c: 'snowfall', name: 'Snow 5' },
      { s: 'ell', p: [-9.37, -1.1], rx: 1.2, ry: 0.4, c: 'snowfall', name: 'Snow 6' },
      { s: 'ell', p: [0.69, -1.1], rx: 1.2, ry: 0.4, c: 'snowfall', name: 'Snow 7' },
    ],
  },
  coin: {
    name: 'Coin', size: [18, 80, 40], ground: 'urban', note: 'A small relic: a coin set in a plaza, like a worn monument disc. Best on town.',
    shapes: [
      { s: 'poly', pts: [[-12.5, -12.5], [12.5, -12.5], [12.5, 12.5], [-12.5, 12.5], [-12.5, -12.5]], c: 'rgba(70,66,60,.5)', open: true, line: 0.2, name: 'Square edge' },
      { s: 'ball', p: [1.4, 2], r: 10.2, c: 'shade', o: 1.2, name: 'Shadow' },
      { s: 'ball', p: [0, 0], r: 10, c: '#a99d84', line: 0.12, name: 'Coin' },
      { s: 'ell', p: [0, 0], rx: 9.7, ry: 9.7, c: 'rgba(70,62,44,.4)', open: true, line: 0.6, name: 'Milled edge' },
      { s: 'ell', p: [0, 0], rx: 8, ry: 8, c: 'rgba(70,62,44,.55)', open: true, line: 0.2, name: 'Inner ring' },
      { s: 'ell', p: [-0.5, -1], rx: 3.2, ry: 4.2, c: '#b9ad94', rot: 11, name: 'Worn head' },
      { s: 'ell', p: [0.3, 3.8], rx: 4.2, ry: 1.8, c: 'rgba(60,54,40,.25)', name: 'Worn shoulders' },
      { s: 'ball', p: [0.54, -5.88], r: 0.25, c: 'rgba(60,54,40,.3)', name: 'Speck 1' },
      { s: 'ball', p: [3.1, -3.08], r: 0.25, c: 'rgba(235,228,210,.5)', name: 'Speck 2' },
      { s: 'ball', p: [-2.03, -5.66], r: 0.25, c: 'rgba(60,54,40,.3)', name: 'Speck 3' },
      { s: 'ball', p: [-4.62, -2.54], r: 0.25, c: 'rgba(235,228,210,.5)', name: 'Speck 4' },
      { s: 'ball', p: [4.06, -6.4], r: 0.25, c: 'rgba(60,54,40,.3)', name: 'Speck 5' },
      { s: 'ball', p: [-6.27, 1.03], r: 0.25, c: 'rgba(235,228,210,.5)', name: 'Speck 6' },
      { s: 'ball', p: [6.06, 2.43], r: 0.25, c: 'rgba(60,54,40,.3)', name: 'Speck 7' },
      { s: 'ball', p: [-4.68, -6.21], r: 0.25, c: 'rgba(235,228,210,.5)', name: 'Speck 8' },
    ],
  },
  ring: {
    name: 'Ring crater', size: [80, 320, 170], hollow: true, note: 'Wrong-sized landscape: a perfectly round crater, like a bucket pressed into the sand.',
    shapes: [
      { s: 'ball', p: [0, 0], r: 9, c: 'rgba(70,52,28,.07)', name: 'Floor' },
      { s: 'ell', p: [0.2, 0.3], rx: 10, ry: 10, c: 'rgba(120,96,60,.22)', open: true, line: 1.2, name: 'Rim shadow' },
      { s: 'ell', p: [0, 0], rx: 10, ry: 10, c: 'rgba(60,44,22,.2)', open: true, line: 1, a0: -20, a1: 155, name: 'Rim, dark side' },
      { s: 'ell', p: [0, 0], rx: 10, ry: 10, c: 'rgba(60,44,22,.25)', open: true, line: 1, a0: 15, a1: 120, name: 'Rim, darkest' },
      { s: 'ell', p: [0, 0], rx: 10, ry: 10, c: 'rgba(255,248,228,.25)', open: true, line: 1, a0: 160, a1: 335, name: 'Rim, lit side' },
      { s: 'ell', p: [0, 0], rx: 10, ry: 10, c: 'rgba(255,248,228,.3)', open: true, line: 1, a0: 195, a1: 300, name: 'Rim, brightest' },
      { s: 'ell', p: [0, 0], rx: 9, ry: 9, c: 'rgba(70,52,28,.32)', open: true, line: 0.06, name: 'Inner edge' },
    ],
  },
  groove: {
    name: 'Straight groove', size: [80, 400, 220], long: true, note: 'Wrong-sized landscape: a dead-straight channel with even ribs, like the groove of a hose.',
    shapes: [
      { s: 'slab', a: [-10, 0], b: [10, 0], w: 2.28, c: 'rgba(40,50,30,.35)', name: 'Shadow' },
      { s: 'slab', a: [-10, 0], b: [10, 0], w: 1.8, c: 'waterEdge', name: 'Banks' },
      { s: 'slab', a: [-10, 0], b: [10, 0], w: 1.2, c: 'water', name: 'Water' },
      { s: 'bar', a: [-9.6, -0.6], b: [-9.18, 0.6], w: 0.06, c: 'ripple', name: 'Rib 1' },
      { s: 'bar', a: [-8.76, -0.6], b: [-8.34, 0.6], w: 0.06, c: 'ripple', name: 'Rib 2' },
      { s: 'bar', a: [-7.92, -0.6], b: [-7.5, 0.6], w: 0.06, c: 'ripple', name: 'Rib 3' },
      { s: 'bar', a: [-7.08, -0.6], b: [-6.66, 0.6], w: 0.06, c: 'ripple', name: 'Rib 4' },
      { s: 'bar', a: [-6.24, -0.6], b: [-5.82, 0.6], w: 0.06, c: 'ripple', name: 'Rib 5' },
      { s: 'bar', a: [-5.4, -0.6], b: [-4.98, 0.6], w: 0.06, c: 'ripple', name: 'Rib 6' },
      { s: 'bar', a: [-4.56, -0.6], b: [-4.14, 0.6], w: 0.06, c: 'ripple', name: 'Rib 7' },
      { s: 'bar', a: [-3.72, -0.6], b: [-3.3, 0.6], w: 0.06, c: 'ripple', name: 'Rib 8' },
      { s: 'bar', a: [-2.88, -0.6], b: [-2.46, 0.6], w: 0.06, c: 'ripple', name: 'Rib 9' },
      { s: 'bar', a: [-2.04, -0.6], b: [-1.62, 0.6], w: 0.06, c: 'ripple', name: 'Rib 10' },
      { s: 'bar', a: [-1.2, -0.6], b: [-0.78, 0.6], w: 0.06, c: 'ripple', name: 'Rib 11' },
      { s: 'bar', a: [-0.36, -0.6], b: [0.06, 0.6], w: 0.06, c: 'ripple', name: 'Rib 12' },
      { s: 'bar', a: [0.48, -0.6], b: [0.9, 0.6], w: 0.06, c: 'ripple', name: 'Rib 13' },
      { s: 'bar', a: [1.32, -0.6], b: [1.74, 0.6], w: 0.06, c: 'ripple', name: 'Rib 14' },
      { s: 'bar', a: [2.16, -0.6], b: [2.58, 0.6], w: 0.06, c: 'ripple', name: 'Rib 15' },
      { s: 'bar', a: [3, -0.6], b: [3.42, 0.6], w: 0.06, c: 'ripple', name: 'Rib 16' },
      { s: 'bar', a: [3.84, -0.6], b: [4.26, 0.6], w: 0.06, c: 'ripple', name: 'Rib 17' },
      { s: 'bar', a: [4.68, -0.6], b: [5.1, 0.6], w: 0.06, c: 'ripple', name: 'Rib 18' },
      { s: 'bar', a: [5.52, -0.6], b: [5.94, 0.6], w: 0.06, c: 'ripple', name: 'Rib 19' },
      { s: 'bar', a: [6.36, -0.6], b: [6.78, 0.6], w: 0.06, c: 'ripple', name: 'Rib 20' },
      { s: 'bar', a: [7.2, -0.6], b: [7.62, 0.6], w: 0.06, c: 'ripple', name: 'Rib 21' },
      { s: 'bar', a: [8.04, -0.6], b: [8.46, 0.6], w: 0.06, c: 'ripple', name: 'Rib 22' },
      { s: 'bar', a: [8.88, -0.6], b: [9.3, 0.6], w: 0.06, c: 'ripple', name: 'Rib 23' },
    ],
  },
  marble: {
    name: 'Half-buried marble', size: [40, 200, 90], note: 'Wrong-sized landscape: a glass ball half sunk in snow, a mouldy seam round it.',
    shapes: [
      { s: 'ball', p: [1.4, 2], r: 10.2, c: 'shade', o: 1.15, name: 'Shadow' },
      { s: 'ball', p: [0, 0], r: 10, c: '#5f7686', name: 'Glass, dark' },
      { s: 'ball', p: [-1.2, -1.4], r: 8, c: '#a9bdc9', name: 'Glass' },
      { s: 'ball', p: [-2.6, -3], r: 4, c: '#dbe5ec', name: 'Glass, light' },
      { s: 'ell', p: [0, 0], rx: 10, ry: 10, c: 'rgba(40,55,66,.6)', open: true, line: 0.14, name: 'Edge' },
      { s: 'ell', p: [1, 0.5], rx: 5.5, ry: 2, c: 'rgba(70,110,150,.5)', open: true, line: 1, rot: 40, name: 'Blue ribbon' },
      { s: 'ell', p: [-1, 1], rx: 4.5, ry: 1.5, c: 'rgba(190,120,60,.4)', open: true, line: 0.7, rot: -29, name: 'Orange ribbon' },
      { s: 'bar', a: [0, -10], b: [0, 10], w: 0.16, c: 'rgba(30,38,34,.7)', name: 'Seam' },
      { s: 'ball', p: [-0.17, 5.92], r: 0.37, c: 'rgba(104,120,70,.7)', name: 'Mould 1' },
      { s: 'ball', p: [-0.38, 3.1], r: 0.39, c: 'rgba(78,98,52,.75)', name: 'Mould 2' },
      { s: 'ball', p: [-0.31, -6.11], r: 0.27, c: 'rgba(104,120,70,.7)', name: 'Mould 3' },
      { s: 'ball', p: [-0.3, 4.94], r: 0.32, c: 'rgba(78,98,52,.75)', name: 'Mould 4' },
      { s: 'ball', p: [0.3, -2.01], r: 0.27, c: 'rgba(104,120,70,.7)', name: 'Mould 5' },
      { s: 'ball', p: [0.04, -0.93], r: 0.52, c: 'rgba(78,98,52,.75)', name: 'Mould 6' },
      { s: 'ball', p: [0.29, 5.87], r: 0.33, c: 'rgba(104,120,70,.7)', name: 'Mould 7' },
      { s: 'ball', p: [-0.11, -1.56], r: 0.52, c: 'rgba(78,98,52,.75)', name: 'Mould 8' },
      { s: 'ball', p: [-0.28, 8.42], r: 0.3, c: 'rgba(104,120,70,.7)', name: 'Mould 9' },
      { s: 'ball', p: [-0.21, -4.93], r: 0.4, c: 'rgba(78,98,52,.75)', name: 'Mould 10' },
      { s: 'ball', p: [-0.19, 1.64], r: 0.25, c: 'rgba(104,120,70,.7)', name: 'Mould 11' },
      { s: 'ball', p: [-0.1, -1.49], r: 0.42, c: 'rgba(78,98,52,.75)', name: 'Mould 12' },
      { s: 'ell', p: [-4, -4.5], rx: 1.8, ry: 1, c: 'rgba(255,255,255,.55)', rot: -40, name: 'Glint' },
      { s: 'poly', pts: [[-8.9, 3.23], [-7.5, 3.02], [-6.1, 3.14], [-4.7, 3.21], [-3.3, 2.46], [-1.9, 3.48], [-0.5, 3.34], [0.9, 3.45], [2.3, 3.36], [3.7, 2.87], [5.1, 2.88], [6.5, 2.52], [7.9, 3.16], [9.3, 2.47], [9.7, 4.02], [8.73, 5.83], [7.42, 7.42], [5.83, 8.73], [4.02, 9.7], [2.05, 10.3], [0, 10.5], [-2.05, 10.3], [-4.02, 9.7], [-5.83, 8.73], [-7.42, 7.42], [-8.73, 5.83], [-9.7, 4.02]], c: 'snow', name: 'Snow drift' },
    ],
  },
  can: {
    name: 'Smooth tower', size: [40, 200, 80], note: 'Wrong-sized landscape: a doorless, windowless round tower. From above, a drinks can.',
    shapes: [
      { s: 'poly', pts: [[-9, 3], [19, 14.5], [15.5, 18.5], [9, 6]], c: 'rgba(40,34,28,.28)', name: 'Tower shadow' },
      { s: 'ball', p: [1.5, 2], r: 10, c: 'rgba(40,34,28,.28)', name: 'Shadow' },
      { s: 'ball', p: [0, 0], r: 10, c: '#b6b8bc', line: 0.14, name: 'Rim' },
      { s: 'ball', p: [0, 0], r: 9, c: '#8f9298', name: 'Rim, inside' },
      { s: 'ball', p: [0, 0], r: 8.2, c: '#c5c7cb', name: 'Lid' },
      { s: 'ell', p: [0, 0], rx: 8.2, ry: 8.2, c: 'rgba(70,70,76,.5)', open: true, line: 0.1, name: 'Lid edge' },
      { s: 'ball', p: [-2.5, -2.5], r: 4.5, c: 'rgba(255,255,255,.28)', name: 'Shine' },
      { s: 'ell', p: [2.8, 0], rx: 3.4, ry: 2, c: '#6e7176', name: 'Opening' },
      { s: 'ell', p: [-1.4, 0], rx: 2.6, ry: 1.6, c: '#d4d6d9', name: 'Tab' },
      { s: 'ball', p: [-1.4, 0], r: 0.6, c: '#7a7d82', name: 'Rivet' },
    ],
  },
}
