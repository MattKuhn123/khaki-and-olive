// SAFFRON & VIOLET's map props: quiet scenery painted into the ground (looks only). How a prop is laid out: src/data/props.ts.
import type { GearShape } from '../../data/gear'
import type { PropPiece } from '../../data/props'
export type { PropPiece } from '../../data/props'

/** A ploughed or standing field: strips of earth and crop side by side. */
function field(crop: string, crop2: string, soil: string): GearShape[] {
  const out: GearShape[] = [{ s: 'box', p: [-10.4, -6.4], w: 20.8, h: 12.8, c: soil, o: 0.75, name: 'Soil' }]
  for (let i = 0; i < 12; i++) out.push({ s: 'bar', a: [-10, -5.8 + i * 1.05], b: [10, -5.8 + i * 1.05], w: 0.62, c: i % 2 ? crop : crop2, name: `Row ${i + 1}` })
  return out
}
const spokes = (n: number, r: number, c: string): GearShape[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI; return { s: 'bar', a: [-Math.cos(a) * r, -Math.sin(a) * r], b: [Math.cos(a) * r, Math.sin(a) * r], w: 0.8, c, name: `Spoke ${i + 1}` } as GearShape })

export const PROPS: Record<string, PropPiece> = {
  field: { name: 'Wheat field', size: [40, 200, 90], ground: 'desert', note: 'Standing wheat in rows. Men walk straight through it.', shapes: field('#d8b24a', '#c39a3a', '#8a7a3c') },
  plough: { name: 'Ploughed field', size: [40, 200, 90], note: 'Bare earth in furrows.', shapes: field('#7a5a38', '#93704a', '#6a4c2e') },
  hay: {
    name: 'Haystack', size: [8, 40, 16], note: 'A round stack of hay.',
    shapes: [
      { s: 'ball', p: [2.4, 3], r: 10, c: 'shade', name: 'Shadow' },
      { s: 'ball', p: [0, 0], r: 10, c: '#c39a3a', line: 0.5, name: 'Stack' },
      { s: 'ball', p: [-1.6, -1.8], r: 7.2, c: '#d8b24a', name: 'Upper hay' },
      { s: 'ball', p: [-2.8, -3], r: 4, c: '#ecca68', name: 'Top' },
      { s: 'bar', a: [-6, 4], b: [-1, 7.6], w: 0.6, c: '#93702a', name: 'Straw 1' },
      { s: 'bar', a: [3, -7.6], b: [7.4, -2.6], w: 0.6, c: '#93702a', name: 'Straw 2' },
      { s: 'bar', a: [4, 3], b: [7.4, 5], w: 0.6, c: '#93702a', name: 'Straw 3' },
    ],
  },
  fence: {
    name: 'Split-rail fence', size: [20, 160, 46], long: true, note: 'Two rails on posts, along a line.',
    shapes: [
      { s: 'bar', a: [-10, 0.7], b: [10, 0.7], w: 0.5, c: 'shade', name: 'Shadow' },
      { s: 'bar', a: [-10, 0.2], b: [10, 0.2], w: 0.42, c: '#6a4c2c', name: 'Low rail' },
      { s: 'bar', a: [-10, -0.45], b: [10, -0.45], w: 0.42, c: '#8a6a42', name: 'High rail' },
      ...[-10, -5, 0, 5, 10].map((x, i): GearShape => ({ s: 'box', p: [x - 0.35, -1.1], w: 0.7, h: 2.1, c: '#4a3420', name: `Post ${i + 1}` })),
    ],
  },
  tent: {
    name: 'Army tent', size: [14, 50, 24], note: 'A round striped tent in your colours.',
    shapes: [
      { s: 'ball', p: [2.6, 3.2], r: 10, c: 'shade', name: 'Shadow' },
      { s: 'ball', p: [0, 0], r: 10, c: '#efe0b8', line: 0.5, name: 'Cloth' },
      ...[0, 1, 2, 3, 4, 5].map((i): GearShape => { const a = (i / 6) * Math.PI * 2, w = Math.PI / 12; return { s: 'poly', pts: [[0, 0], [Math.cos(a - w) * 9.8, Math.sin(a - w) * 9.8], [Math.cos(a + w) * 9.8, Math.sin(a + w) * 9.8]], c: '#e0941a', name: `Stripe ${i + 1}` } }),
      { s: 'ball', p: [0, 0], r: 1.5, c: '#6a4c2c', name: 'Pole' },
    ],
  },
  banner: {
    name: 'Banner', size: [10, 40, 20], note: 'Your sun on a tall banner.',
    shapes: [
      { s: 'ell', p: [3.4, 9.6], rx: 4.4, ry: 1.4, c: 'shade', name: 'Shadow' },
      { s: 'bar', a: [-4, 10], b: [-4, -10], w: 1, c: '#6a4c2c', name: 'Pole' },
      { s: 'poly', pts: [[-3.6, -9.4], [7, -8.6], [5, -5], [7, -1.4], [-3.6, -0.6]], c: '#f2a51c', line: 0.5, name: 'Cloth' },
      { s: 'ball', p: [0.6, -5], r: 2.3, c: '#b3261c', name: 'Sun' },
    ],
  },
  cart: {
    name: 'Hay cart', size: [10, 40, 17], note: 'A farm cart left by the road.',
    shapes: [
      { s: 'box', p: [-6, -3], w: 15, h: 9, c: 'shade', name: 'Shadow' },
      { s: 'bar', a: [6, -1.6], b: [13, -1.2], w: 0.7, c: '#5f4628', name: 'Shaft 1' },
      { s: 'bar', a: [6, 1.6], b: [13, 1.2], w: 0.7, c: '#5f4628', name: 'Shaft 2' },
      { s: 'box', p: [-8, -4.4], w: 15, h: 8.8, c: '#8a6a42', line: 0.5, name: 'Bed' },
      { s: 'ell', p: [-1, 0], rx: 5.8, ry: 3.4, c: '#d8b24a', name: 'Hay' },
      { s: 'box', p: [-3.4, -6], w: 6, h: 1.4, c: '#3f2c18', name: 'Wheel 1' },
      { s: 'box', p: [-3.4, 4.6], w: 6, h: 1.4, c: '#3f2c18', name: 'Wheel 2' },
    ],
  },
  wheel: {
    name: 'Mill wheel', size: [14, 50, 24], note: 'The water wheel on the side of a mill.',
    shapes: [
      { s: 'ball', p: [1.6, 2], r: 10, c: 'shade', name: 'Shadow' },
      ...spokes(4, 9.4, '#5f4628'),
      { s: 'ell', p: [0, 0], rx: 9.4, ry: 9.4, c: '#7a5a34', open: true, line: 1.6, name: 'Rim' },
      { s: 'ell', p: [0, 0], rx: 6, ry: 6, c: '#6a4c2c', open: true, line: 0.7, name: 'Inner rim' },
      { s: 'ball', p: [0, 0], r: 1.8, c: '#3f2c18', name: 'Hub' },
    ],
  },
  // ---- the strange things in the clerk's book (intel.ts): each lies on the battlefield it was found on
  grater: {
    name: 'Tower of windows', size: [40, 220, 100], long: true, note: "Intel object: a steel cheese grater lying on its side.",
    shapes: [
      { s: 'poly', pts: [[-9.2, -3], [10.8, -2.2], [10.8, 5.2], [-9.2, 6]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-10, -4.6], [8, -3.6], [8, 3.6], [-10, 4.6]], c: '#a9b3ba', line: 0.2, name: 'Wall' },
      { s: 'poly', pts: [[-10, -4.6], [8, -3.6], [8, -2.6], [-10, -3.4]], c: '#dfe6ea', name: 'Lit edge' },
      ...Array.from({ length: 24 }, (_, i): GearShape => ({ s: 'ell', p: [-8.4 + (i % 8) * 2.1, -2.2 + Math.floor(i / 8) * 2.2], rx: 0.6, ry: 0.42, c: '#4d5860', name: `Window ${i + 1}` })),
      { s: 'box', p: [-10.5, -4.9], w: 0.9, h: 9.8, c: '#6d7880', name: 'Foot' },
      { s: 'poly', pts: [[8, -2.4], [10, -2], [10, 2], [8, 2.4]], c: '#3c464d', open: true, line: 0.8, name: 'Handle' },
    ],
  },
  peg: {
    name: 'Great jaw', size: [40, 220, 90], long: true, note: 'Intel object: a wooden clothes peg lying flat, steel spring in its middle.',
    shapes: [
      { s: 'poly', pts: [[-9.3, -1.4], [10.7, -0.6], [10.7, 2.8], [-9.3, 3.6]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-10, -2.5], [10, -1.7], [10, -0.25], [-10, -0.35]], c: '#d9b57c', line: 0.12, name: 'Beam' },
      { s: 'poly', pts: [[-10, 0.35], [10, 0.25], [10, 1.7], [-10, 2.5]], c: '#c29c62', line: 0.12, name: 'Beam' },
      { s: 'bar', a: [-9, -1.8], b: [9, -1.25], w: 0.18, c: '#f0d6a4', name: 'Grain' },
      ...[-1.5, -0.8, -0.1, 0.6].map((x, i): GearShape => ({ s: 'ell', p: [x, 0], rx: 0.4, ry: 3, c: '#7d868d', open: true, line: 0.34, name: `Coil ${i + 1}` })),
    ],
  },
  whisk: {
    name: 'Open cage', size: [40, 220, 90], long: true, note: 'Intel object: a wire whisk lying flat.',
    shapes: [
      { s: 'ell', p: [5.2, 1.2], rx: 5.2, ry: 3.4, c: 'shade', name: 'Shadow' },
      { s: 'bar', a: [-9.6, 1], b: [0, 1], w: 1.5, c: 'shade', name: 'Handle shadow' },
      { s: 'bar', a: [-10, 0], b: [0, 0], w: 1.4, c: '#8d989f', name: 'Handle' },
      { s: 'bar', a: [-9.6, -0.35], b: [-0.4, -0.35], w: 0.3, c: '#e4eaee', name: 'Shine' },
      ...[3.3, 2.1, 0.9].map((r, i): GearShape => ({ s: 'ell', p: [4.9, 0], rx: 5.1, ry: r, c: ['#cfd7dc', '#aeb8bf', '#e6ecef'][i], open: true, line: 0.32, name: `Wires ${i + 1}` })),
      { s: 'ball', p: [0, 0], r: 1, c: '#6d7880', name: 'Neck' },
    ],
  },
  bottlecap: {
    name: 'Toothed shield', size: [16, 80, 34], note: 'Intel object: a bottle cap lying teeth down.',
    shapes: [
      { s: 'ball', p: [1.4, 1.8], r: 10, c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: Array.from({ length: 42 }, (_, i): [number, number] => { const a = (i / 42) * Math.PI * 2, r = i % 2 ? 8.9 : 10; return [Math.cos(a) * r, Math.sin(a) * r] }), c: '#8f979c', line: 0.4, name: 'Teeth' },
      { s: 'ball', p: [0, 0], r: 8, c: '#b3372a', name: 'Paint' },
      { s: 'ball', p: [-0.8, -0.9], r: 6.4, c: '#cf4a38', name: 'Lit paint' },
      { s: 'ell', p: [0, 0], rx: 5, ry: 5, c: '#f0dcb0', open: true, line: 0.7, name: 'Ring' },
      { s: 'ell', p: [2.4, 1.6], rx: 2.2, ry: 1.3, c: '#7d231b', name: 'Dent' },
    ],
  },
  // ---- the deep forest
  oak: {
    name: 'Great oak roots', size: [40, 160, 70], ground: 'swamp', note: 'The roots and fallen leaves round a very old tree. Put a small thick wood on top.',
    shapes: [
      { s: 'ball', p: [0, 0], r: 10, c: '#5d5a2e', o: 0.5, name: 'Leaf litter' },
      ...Array.from({ length: 11 }, (_, i): GearShape => { const a = (i / 11) * Math.PI * 2, r = 8 + (i % 3); return { s: 'bar', a: [Math.cos(a) * 3, Math.sin(a) * 3], b: [Math.cos(a + 0.16) * r, Math.sin(a + 0.16) * r], w: 1.1 - (i % 3) * 0.2, c: i % 2 ? '#5a4027' : '#6e5133', name: `Root ${i + 1}` } }),
      ...Array.from({ length: 26 }, (_, i): GearShape => { const a = i * 2.4, r = 4 + ((i * 7) % 6); return { s: 'ell', p: [Math.cos(a) * r, Math.sin(a) * r], rx: 0.42, ry: 0.26, c: ['#b4742e', '#8f5a26', '#c89a3a'][i % 3], name: `Leaf ${i + 1}` } }),
    ],
  },
  stump: {
    name: 'Tree stump', size: [8, 34, 13], note: 'Where a tree was felled.',
    shapes: [
      { s: 'ball', p: [2.4, 3], r: 9.4, c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: Array.from({ length: 16 }, (_, i): [number, number] => { const a = (i / 16) * Math.PI * 2, r = i % 3 ? 8.6 : 10.4; return [Math.cos(a) * r, Math.sin(a) * r] }), c: '#4f3822', line: 0.5, name: 'Bark' },
      { s: 'ball', p: [-0.4, -0.6], r: 7, c: '#c79a62', name: 'Cut' },
      { s: 'ell', p: [-0.4, -0.6], rx: 4.7, ry: 4.7, c: '#9c7142', open: true, line: 0.6, name: 'Ring 1' },
      { s: 'ell', p: [-0.4, -0.6], rx: 2.4, ry: 2.4, c: '#9c7142', open: true, line: 0.6, name: 'Ring 2' },
    ],
  },
  logs: {
    name: 'Log pile', size: [12, 60, 24], note: 'Felled trunks stacked on their sides.',
    shapes: [
      { s: 'box', p: [-9, -4], w: 21, h: 12, c: 'shade', name: 'Shadow' },
      ...[-4.4, -1.4, 1.6, 4.6].flatMap((y, i): GearShape[] => [{ s: 'bar', a: [-9.4 + (i % 2), y], b: [9 + (i % 2), y], w: 2.9, c: i % 2 ? '#6b4b2d' : '#7a5836', name: `Log ${i + 1}` }, { s: 'bar', a: [-9 + (i % 2), y - 0.8], b: [8.6 + (i % 2), y - 0.8], w: 0.6, c: '#a07c50', name: `Light ${i + 1}` }, { s: 'ball', p: [9.4 + (i % 2), y], r: 1.4, c: '#d8b07a', name: `End ${i + 1}` }]),
    ],
  },
  toadstools: {
    name: 'Toadstools', size: [8, 40, 14], note: 'A ring of red caps.',
    shapes: Array.from({ length: 8 }, (_, i): GearShape[] => { const a = (i / 8) * Math.PI * 2, x = Math.cos(a) * 7.6, y = Math.sin(a) * 6.4, r = 1.5 + (i % 3) * 0.45; return [{ s: 'ball', p: [x + 0.5, y + 0.7], r, c: 'shade', name: `Shadow ${i + 1}` }, { s: 'ball', p: [x, y], r, c: '#b8402c', name: `Cap ${i + 1}` }, { s: 'ball', p: [x - 0.4, y - 0.4], r: 0.35, c: '#f6ead0', name: `Spot ${i + 1}` }] }).flat(),
  },
  lantern: {
    name: 'Lantern on a post', size: [8, 30, 12], ground: 'swamp', note: 'A light left burning in the wood.',
    shapes: [
      { s: 'ball', p: [0, 0], r: 60, c: '#ffc25a', o: 0.07, name: 'Far glow' }, { s: 'ball', p: [0, 0], r: 38, c: '#ffc25a', o: 0.1, name: 'Glow' }, { s: 'ball', p: [0, 0], r: 18, c: '#ffd884', o: 0.22, name: 'Near glow' },
      { s: 'bar', a: [-3, 10], b: [-3, -8], w: 1.3, c: '#4a3420', name: 'Post' }, { s: 'bar', a: [-3, -8], b: [2, -8], w: 1, c: '#4a3420', name: 'Arm' },
      { s: 'box', p: [-0.6, -6.6], w: 5.2, h: 6.6, c: '#2c2118', name: 'Frame' }, { s: 'box', p: [0.3, -5.6], w: 3.4, h: 4.6, c: '#ffd45e', name: 'Light' }, { s: 'box', p: [1.3, -4.6], w: 1.4, h: 3, c: '#fff6cf', name: 'Flame' },
    ],
  },
  strainer: {
    name: 'Lantern of a saint', size: [30, 160, 60], long: true, note: 'Intel object: an acorn-shaped tea strainer on its chain.',
    shapes: [
      { s: 'ell', p: [-3, 1.4], rx: 6.4, ry: 4.8, c: 'shade', name: 'Shadow' },
      { s: 'ell', p: [-4, 0], rx: 6, ry: 4.4, c: '#aab4bb', line: 0.25, name: 'Cup' },
      { s: 'ell', p: [-5, -1.2], rx: 3.6, ry: 2, c: '#dfe6ea', name: 'Lit side' },
      ...Array.from({ length: 21 }, (_, i): GearShape => ({ s: 'ball', p: [-7.6 + (i % 7) * 1.1, -1.9 + Math.floor(i / 7) * 1.9], r: 0.27, c: '#434d55', name: `Hole ${i + 1}` })),
      { s: 'box', p: [0.6, -4.2], w: 1.7, h: 8.4, c: '#79848c', line: 0.2, name: 'Collar' },
      { s: 'poly', pts: [[2.2, -3.4], [4.6, -1], [4.6, 1], [2.2, 3.4]], c: '#96a1a9', line: 0.2, name: 'Cap' },
      ...Array.from({ length: 7 }, (_, i): GearShape => ({ s: 'ell', p: [5.4 + i * 0.75, Math.sin(i * 1.1) * 0.7], rx: 0.5, ry: 0.3, c: '#5f6a72', open: true, line: 0.2, name: `Link ${i + 1}` })),
    ],
  },
  thimble: {
    name: 'Round helm', size: [16, 90, 34], note: 'Intel object: a thimble standing mouth down.',
    shapes: [
      { s: 'ell', p: [3, 7], rx: 9, ry: 4, c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-8, 7.4], [-6.4, -5.4], [-4.2, -9], [0, -10], [4.2, -9], [6.4, -5.4], [8, 7.4], [4, 9.2], [-4, 9.2]], c: '#b9a26a', line: 0.4, name: 'Bowl' },
      { s: 'poly', pts: [[-7, 6], [-5.6, -5.2], [-3.4, -8.4], [-1.6, -8.8], [-2.6, 7]], c: '#e9d69c', name: 'Lit side' },
      ...Array.from({ length: 30 }, (_, i): GearShape => ({ s: 'ball', p: [-4.6 + (i % 6) * 1.85 + (Math.floor(i / 6) % 2) * 0.5, -6.8 + Math.floor(i / 6) * 2.3], r: 0.45, c: '#806a3a', name: `Dent ${i + 1}` })),
      { s: 'bar', a: [-7.8, 6.4], b: [7.8, 6.4], w: 1.3, c: '#d8c384', name: 'Rim' },
    ],
  },
  safetypin: {
    name: 'Self-firing bow', size: [40, 220, 90], long: true, note: 'Intel object: a safety pin lying open.',
    shapes: [
      { s: 'bar', a: [-8, 2.4], b: [8.4, 2.4], w: 0.8, c: 'shade', name: 'Shadow' },
      { s: 'bar', a: [-8.4, 1.4], b: [8, 1.4], w: 0.62, c: '#aeb8bf', name: 'Stave' }, { s: 'bar', a: [-8.4, 1.25], b: [8, 1.25], w: 0.2, c: '#eef3f5', name: 'Shine' },
      { s: 'bar', a: [-8.4, 0.2], b: [6.6, -4.4], w: 0.5, c: '#aeb8bf', name: 'Arm' }, { s: 'poly', pts: [[6.4, -4.7], [9.4, -5.3], [6.7, -4]], c: '#dfe6ea', name: 'Point' },
      { s: 'ell', p: [-9, 0.8], rx: 1.3, ry: 1.3, c: '#7d888f', open: true, line: 0.6, name: 'Coil' },
      { s: 'poly', pts: [[6.6, 2.6], [6.4, -0.8], [7.8, -1.6], [9.6, -0.8], [10, 1], [9.4, 2.6]], c: '#c7d0d6', line: 0.2, name: 'Head' },
    ],
  },
  marble: {
    name: 'Frozen storm', size: [16, 80, 30], note: 'Intel object: a glass marble with a twist of colour inside.',
    shapes: [
      { s: 'ell', p: [3, 5], rx: 10, ry: 7, c: 'shade', name: 'Shadow' }, { s: 'ell', p: [4, 6], rx: 5, ry: 3, c: '#c4f0e4', o: 0.5, name: 'Light through it' },
      { s: 'ball', p: [0, 0], r: 10, c: '#4f9c9c', line: 0.4, name: 'Glass' }, { s: 'ball', p: [1, 1.2], r: 8, c: '#7cc4bd', name: 'Inner glass' },
      { s: 'poly', pts: [[-7, 3], [-2, -2.6], [3, -1], [7.4, -4.4], [6.4, 0.4], [2, 2.6], [-2, 1], [-5.4, 5.4]], c: '#e0603a', name: 'Red twist' },
      { s: 'poly', pts: [[-6, 0.4], [-1, -4.6], [4, -3.4], [6.4, -6], [4.6, -1.4], [-1, -1.6], [-6, 3]], c: '#f4d060', name: 'Gold twist' },
      { s: 'ell', p: [-4, -5], rx: 2.8, ry: 1.7, c: '#ffffff', o: 0.9, name: 'Shine' },
    ],
  },
  // ---- the mountains
  corkscrew: {
    name: 'Stair with no steps', size: [30, 160, 60], long: true, note: 'Intel object: a corkscrew lying on its side.',
    shapes: [
      { s: 'bar', a: [-9, 1.6], b: [6, 1.6], w: 2, c: 'shade', name: 'Shadow' }, { s: 'box', p: [6, -5.4], w: 3.4, h: 13, c: 'shade', name: 'Handle shadow' },
      { s: 'bar', a: [0, 0], b: [6, 0], w: 0.9, c: '#8d989f', name: 'Shaft' },
      ...Array.from({ length: 8 }, (_, i): GearShape => ({ s: 'bar', a: [-8.4 + i * 1.1, i % 2 ? -1.7 : 1.7], b: [-7.3 + i * 1.1, i % 2 ? 1.7 : -1.7], w: 0.75, c: i % 2 ? '#dfe6ea' : '#8a959c', name: `Turn ${i + 1}` })),
      { s: 'poly', pts: [[-8.2, 1.9], [-10, 0.2], [-7.9, 1.1]], c: '#dfe6ea', name: 'Point' },
      { s: 'box', p: [5.4, -6.4], w: 3, h: 12.8, c: '#8a5a34', line: 0.3, name: 'Beam' }, { s: 'box', p: [5.9, -5.8], w: 0.7, h: 11.6, c: '#c08a56', name: 'Lit wood' },
    ],
  },
  ruler: {
    name: 'Counted bridge', size: [40, 220, 90], long: true, note: 'Intel object: a wooden ruler lying flat.',
    shapes: [
      { s: 'box', p: [-9.7, -1], w: 20, h: 3.2, c: 'shade', name: 'Shadow' }, { s: 'box', p: [-10, -1.5], w: 20, h: 3, c: '#e0b768', line: 0.12, name: 'Plank' }, { s: 'box', p: [-10, -1.5], w: 20, h: 0.4, c: '#f4d796', name: 'Lit edge' },
      ...Array.from({ length: 37 }, (_, i): GearShape => ({ s: 'bar', a: [-9.4 + i * 0.5, -1.45], b: [-9.4 + i * 0.5, i % 4 ? -0.95 : -0.45], w: 0.1, c: '#3a2a18', name: `Mark ${i + 1}` })),
      ...Array.from({ length: 25 }, (_, i): GearShape => ({ s: 'bar', a: [-9.4 + i * 0.72, 1.45], b: [-9.4 + i * 0.72, i % 5 ? 1.05 : 0.7], w: 0.1, c: '#3a2a18', name: `Small mark ${i + 1}` })),
      { s: 'ball', p: [9.2, 0], r: 0.45, c: '#4a3a28', name: 'Hole' },
    ],
  },
  candle: {
    name: 'Striped tower', size: [30, 160, 60], long: true, note: 'Intel object: a birthday candle lying on its side.',
    shapes: [
      { s: 'bar', a: [-9, 1.3], b: [8, 1.3], w: 2.3, c: 'shade', name: 'Shadow' }, { s: 'bar', a: [-9.4, 0], b: [7.4, 0], w: 2.4, c: '#f6efe6', name: 'Wax' },
      ...Array.from({ length: 8 }, (_, i): GearShape => ({ s: 'poly', pts: [[-9 + i * 2.1, 1.2], [-8.1 + i * 2.1, 1.2], [-6.9 + i * 2.1, -1.2], [-7.8 + i * 2.1, -1.2]], c: '#e0688c', name: `Stripe ${i + 1}` })),
      { s: 'bar', a: [-9.4, -0.8], b: [7.4, -0.8], w: 0.4, c: '#ffffff', o: 0.7, name: 'Shine' }, { s: 'bar', a: [7.4, 0], b: [10, -0.6], w: 0.36, c: '#2c2622', name: 'Rope' }, { s: 'ell', p: [6, 1.4], rx: 1.3, ry: 0.5, c: '#fbf6ee', name: 'Run wax' },
    ],
  },
  padlock: {
    name: 'Lost gate', size: [16, 90, 34], note: 'Intel object: a brass padlock lying on its back.',
    shapes: [
      { s: 'box', p: [-7, -0.4], w: 16, h: 11.4, c: 'shade', name: 'Shadow' },
      { s: 'ell', p: [0, -2], rx: 5, ry: 7, c: '#7d868d', open: true, line: 2.4, name: 'Arch' }, { s: 'ell', p: [-0.4, -2.4], rx: 5, ry: 7, c: '#dfe6ea', open: true, line: 0.6, name: 'Shine' },
      { s: 'box', p: [-8, -2], w: 16, h: 12, c: '#c89a3a', line: 0.4, name: 'Body' }, { s: 'box', p: [-7.4, -1.4], w: 14.8, h: 2, c: '#f0cf78', name: 'Lit edge' }, { s: 'box', p: [-7.4, 7.4], w: 14.8, h: 2, c: '#96702a', name: 'Low edge' },
      { s: 'ball', p: [0, 3], r: 1.7, c: '#2c2114', name: 'Keyhole' }, { s: 'poly', pts: [[-0.7, 3.4], [0.7, 3.4], [1.2, 7], [-1.2, 7]], c: '#2c2114', name: 'Keyhole 2' },
    ],
  },
  // ---- the castle town
  doorkey: {
    name: 'Battle standard', size: [40, 220, 90], long: true, note: 'Intel object: a brass door key lying flat.',
    shapes: [
      { s: 'ell', p: [-6.4, 1], rx: 3.4, ry: 3, c: 'shade', open: true, line: 1.2, name: 'Bow shadow' }, { s: 'bar', a: [-3, 1.1], b: [9.8, 1.1], w: 1.2, c: 'shade', name: 'Shadow' }, { s: 'box', p: [6, 1.4], w: 3.6, h: 3.4, c: 'shade', name: 'Teeth shadow' },
      { s: 'ell', p: [-6.6, 0], rx: 3.2, ry: 2.8, c: '#a87c2c', open: true, line: 1.3, name: 'Bow' }, { s: 'ell', p: [-6.8, -0.3], rx: 3.2, ry: 2.8, c: '#f0cf78', open: true, line: 0.3, name: 'Shine on the bow' },
      { s: 'bar', a: [-3.2, 0], b: [9.6, 0], w: 1.2, c: '#c89a3a', name: 'Pole' }, { s: 'bar', a: [-3, -0.32], b: [9.4, -0.32], w: 0.3, c: '#f6dc92', name: 'Shine' }, { s: 'ball', p: [-2.6, 0], r: 1, c: '#96702a', name: 'Collar' },
      { s: 'poly', pts: [[5.4, 0.4], [9.4, 0.4], [9.4, 3.2], [8.5, 3.2], [8.5, 2.1], [7.7, 2.1], [7.7, 3.4], [6.7, 3.4], [6.7, 1.8], [6.1, 1.8], [6.1, 3], [5.4, 3]], c: '#c89a3a', line: 0.16, name: 'Teeth' },
    ],
  },
  saltshaker: {
    name: 'Snowing watchtower', size: [30, 160, 60], long: true, note: 'Intel object: a glass salt shaker lying on its side, with some spilled.',
    shapes: [
      { s: 'ell', p: [8.6, 1.4], rx: 3.4, ry: 2.6, c: '#fbfbf6', o: 0.9, name: 'Snow' }, { s: 'ell', p: [11.4, 2.4], rx: 1.7, ry: 1, c: '#fbfbf6', o: 0.7, name: 'More snow' },
      { s: 'poly', pts: [[-8.6, -2.6], [4, -1.6], [4, 4.2], [-8.6, 5.4]], c: 'shade', name: 'Shadow' },
      { s: 'poly', pts: [[-9.4, -3.8], [3, -2.8], [3, 2.8], [-9.4, 3.8]], c: '#bcd8dc', o: 0.85, line: 0.25, name: 'Glass' }, { s: 'poly', pts: [[-8.8, 0.4], [2.6, 0], [2.6, 2.4], [-8.8, 3.3]], c: '#fbfbf6', name: 'Snow inside' },
      ...[-2.4, -0.6, 1.2].map((y, i): GearShape => ({ s: 'bar', a: [-9.2, y * 1.25], b: [2.8, y], w: 0.16, c: '#ffffff', o: 0.7, name: `Facet ${i + 1}` })),
      { s: 'box', p: [2.8, -3.3], w: 2.6, h: 6.6, c: '#98a3aa', line: 0.25, name: 'Collar' }, { s: 'ell', p: [5.4, 0], rx: 2, ry: 3.2, c: '#dfe6ea', line: 0.25, name: 'Dome' },
      ...[[6, -1.4], [6.4, 0], [6, 1.4], [5, -0.7], [5, 0.8]].map(([x, y], i): GearShape => ({ s: 'ball', p: [x, y], r: 0.3, c: '#38424a', name: `Hole ${i + 1}` })),
    ],
  },
  eggtimer: {
    name: 'Prison for sand', size: [30, 160, 60], long: true, note: 'Intel object: a sand egg timer lying on its side.',
    shapes: [
      { s: 'box', p: [-9, -3], w: 19.4, h: 8.4, c: 'shade', name: 'Shadow' },
      { s: 'ell', p: [-4.4, 0], rx: 4.2, ry: 3.5, c: '#c4e0dc', o: 0.85, line: 0.25, name: 'First cell' }, { s: 'ell', p: [4.4, 0], rx: 4.2, ry: 3.5, c: '#c4e0dc', o: 0.85, line: 0.25, name: 'Second cell' }, { s: 'box', p: [-0.9, -0.6], w: 1.8, h: 1.2, c: '#c4e0dc', name: 'Passage' },
      { s: 'ell', p: [-4.4, 1.6], rx: 3.5, ry: 1.7, c: '#e8b45c', name: 'Sand' }, { s: 'ell', p: [4.6, 2.3], rx: 2.5, ry: 1, c: '#e8b45c', name: 'Escaped sand' },
      { s: 'bar', a: [-9, -3.9], b: [9, -3.9], w: 0.9, c: '#a8713c', name: 'Far post' }, { s: 'bar', a: [-9, 4], b: [9, 4], w: 1, c: '#c08a56', name: 'Near post' },
      { s: 'box', p: [-10, -5], w: 1.8, h: 10, c: '#8a5a34', line: 0.25, name: 'Floor' }, { s: 'box', p: [8.2, -5], w: 1.8, h: 10, c: '#8a5a34', line: 0.25, name: 'Roof' }, { s: 'ell', p: [-5.4, -1.7], rx: 1.7, ry: 0.6, c: '#ffffff', o: 0.8, name: 'Shine' },
    ],
  },
  rook: {
    name: 'The keep, too early', size: [16, 90, 34], note: 'Intel object: a chess rook, seen from above.',
    shapes: [
      { s: 'ball', p: [2, 2.6], r: 10, c: 'shade', name: 'Shadow' }, { s: 'ball', p: [0, 0], r: 9.6, c: '#c9b48c', line: 0.4, name: 'Foot' }, { s: 'ball', p: [0, 0], r: 8, c: '#a8926a', name: 'Step' },
      { s: 'ball', p: [0, 0], r: 7.2, c: '#f0e2c0', line: 0.4, name: 'Crown' }, { s: 'ball', p: [0, 0], r: 4.6, c: '#8a7450', name: 'Inside' }, { s: 'ball', p: [0.5, 0.7], r: 4, c: '#a8926a', name: 'Floor' },
      ...[0, 1, 2, 3, 4, 5].map((i): GearShape => { const a = i / 6 * Math.PI * 2 + 0.3; return { s: 'bar', a: [Math.cos(a) * 4.4, Math.sin(a) * 4.4], b: [Math.cos(a) * 7.5, Math.sin(a) * 7.5], w: 1.7, c: '#8a7450', name: `Notch ${i + 1}` } }),
    ],
  },
  well: {
    name: 'Town well', size: [10, 40, 18], note: 'A round stone well with a bucket.',
    shapes: [
      { s: 'ball', p: [2, 2.6], r: 8.6, c: 'shade', name: 'Shadow' }, { s: 'ball', p: [0, 0], r: 8, c: '#a39b8e', line: 0.6, name: 'Stones' }, { s: 'ball', p: [0, 0], r: 5.4, c: '#2b4650', name: 'Water' }, { s: 'ell', p: [-1.6, -1.8], rx: 1.8, ry: 0.8, c: '#9fc4cc', o: 0.7, name: 'Glint' },
      ...Array.from({ length: 9 }, (_, i): GearShape => { const a = i / 9 * Math.PI * 2; return { s: 'bar', a: [Math.cos(a) * 5.4, Math.sin(a) * 5.4], b: [Math.cos(a) * 8, Math.sin(a) * 8], w: 0.5, c: '#6d665c', name: `Joint ${i + 1}` } }),
      { s: 'bar', a: [-9, 0], b: [9, 0], w: 1.4, c: '#7a5836', name: 'Beam' }, { s: 'ball', p: [1, 0], r: 1.9, c: '#96703f', line: 0.3, name: 'Bucket' },
    ],
  },
  stall: {
    name: 'Market stall', size: [12, 60, 24], note: 'A striped awning with goods in front.',
    shapes: [
      { s: 'box', p: [-8, -4], w: 19, h: 14, c: 'shade', name: 'Shadow' }, { s: 'box', p: [-9, 1], w: 18, h: 7, c: '#8a6238', line: 0.3, name: 'Table' },
      ...[-7, -4.4, -1.8, 0.8, 3.4, 6].map((x, i): GearShape => ({ s: 'ball', p: [x + 0.5, 6], r: 1.1, c: ['#c8452c', '#e0a03a', '#7f9a3c'][i % 3], name: `Goods ${i + 1}` })),
      ...Array.from({ length: 6 }, (_, i): GearShape => ({ s: 'box', p: [-10 + i * 3.34, -7], w: 3.4, h: 11, c: i % 2 ? '#f0e4c8' : '#7d4f9a', name: `Stripe ${i + 1}` })), { s: 'bar', a: [-10, -1.6], b: [10, -1.6], w: 0.4, c: '#ffffff', o: 0.5, name: 'Ridge' },
    ],
  },
  barrels: {
    name: 'Barrels', size: [8, 40, 14], note: 'Three barrels, one on its side.',
    shapes: [
      { s: 'ball', p: [-3, -2], r: 5, c: 'shade', name: 'Shadow' }, { s: 'ball', p: [-4.4, -3.6], r: 4.6, c: '#7a5030', line: 0.5, name: 'Barrel' }, { s: 'ball', p: [-4.4, -3.6], r: 3.3, c: '#a87444', name: 'Lid' },
      { s: 'ball', p: [5.4, -3], r: 4.6, c: '#7a5030', line: 0.5, name: 'Barrel 2' }, { s: 'ball', p: [5.4, -3], r: 3.3, c: '#a87444', name: 'Lid 2' },
      { s: 'bar', a: [-4.6, 6.4], b: [5, 6.4], w: 6.4, c: 'shade', name: 'Shadow 2' }, { s: 'bar', a: [-5, 5], b: [4.4, 5], w: 6.4, c: '#8f6038', name: 'Lying barrel' }, { s: 'bar', a: [-2.6, 1.9], b: [-2.6, 8.1], w: 0.8, c: '#4a4640', name: 'Hoop' }, { s: 'bar', a: [2.2, 1.9], b: [2.2, 8.1], w: 0.8, c: '#4a4640', name: 'Hoop 2' },
    ],
  },
  cross: {
    name: 'Market cross', size: [14, 70, 30], note: 'A tall stone cross on round steps, seen from above and a little to one side.',
    shapes: [
      { s: 'ball', p: [1.6, 2.2], r: 10, c: 'shade', name: 'Shadow' }, { s: 'ball', p: [0, 0], r: 10, c: '#a09889', line: 0.35, name: 'First step' }, { s: 'ball', p: [0, -0.4], r: 7.4, c: '#b5ad9d', line: 0.35, name: 'Second step' }, { s: 'ball', p: [0, -0.8], r: 4.8, c: '#c9c1b0', line: 0.35, name: 'Third step' },
      { s: 'bar', a: [0, -1], b: [0, -17], w: 2, c: '#8d8576', name: 'Shaft' }, { s: 'bar', a: [-0.4, -1], b: [-0.4, -17], w: 0.7, c: '#dcd5c5', name: 'Lit shaft' }, { s: 'bar', a: [-4.4, -13], b: [4.4, -13], w: 2, c: '#a89f8f', name: 'Arms' },
    ],
  },
  throne: {
    name: 'Throne', size: [16, 80, 34], note: 'The violet throne on its carpet, facing the gate.',
    shapes: [
      { s: 'box', p: [-17, -4.4], w: 20, h: 8.8, c: '#6b3f8c', line: 0.4, name: 'Carpet' }, { s: 'box', p: [-17, -4.4], w: 20, h: 1, c: '#d8b04a', name: 'Trim' }, { s: 'box', p: [-17, 3.4], w: 20, h: 1, c: '#d8b04a', name: 'Trim 2' },
      { s: 'box', p: [-3, -8], w: 13, h: 17, c: 'shade', name: 'Shadow' }, { s: 'box', p: [-4, -8], w: 12, h: 16, c: '#a89f8f', line: 0.5, name: 'Dais' }, { s: 'box', p: [-1, -5.4], w: 7, h: 10.8, c: '#7a5836', line: 0.4, name: 'Seat' },
      { s: 'box', p: [-0.4, -3.6], w: 4.4, h: 7.2, c: '#7d4f9a', name: 'Cushion' }, { s: 'box', p: [4.4, -6.4], w: 2.6, h: 12.8, c: '#d8b04a', line: 0.4, name: 'Back' }, { s: 'ball', p: [5.7, -6.6], r: 1.4, c: '#f0cf78', name: 'Knob' }, { s: 'ball', p: [5.7, 6.6], r: 1.4, c: '#f0cf78', name: 'Knob 2' },
    ],
  },
}
