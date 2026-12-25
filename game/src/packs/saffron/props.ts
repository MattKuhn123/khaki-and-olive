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
}
