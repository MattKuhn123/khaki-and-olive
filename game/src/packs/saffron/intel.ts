// SAFFRON & VIOLET's Intel file is the royal clerk's inventory (Matt 2026-12-25): a careful, slightly proud clerk writes up
// the strange things found on the field, and is wrong about every one of them. He never names the real thing and never
// doubts himself; the text plays it straight. What a piece of intel is made of: src/data/intel.ts.
import type { Intel, Part } from '../../data/intel'
export type { Intel, Part } from '../../data/intel'

/** The windows in one wall of the tower: rows and columns of small slots, each with its sill. */
function windows(cols: number, rows: number, wide: number, front: boolean, out: number): Part[] {
  const l: Part[] = []
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = ((i + 0.5) / cols - 0.5) * wide, y = 24 - j * (64 / Math.max(1, rows - 1))
    l.push(front ? { k: 'box', x: a, y, z: out, w: 5, h: 3, d: 2 } : { k: 'box', x: out, y, z: a, w: 2, h: 3, d: 5 })
  }
  return l
}
/** One wire of the cage, bowed out from the neck to the crown and back: short bars laid along a curve, in the plane at angle a. */
function wire(a: number): Part[] {
  const l: Part[] = []
  for (let i = 0; i <= 26; i++) {
    const p = (i / 26) * Math.PI, r = Math.sin(p) ** 0.7 * 21, y = 2 + 58 * (1 - Math.cos(p)) / 2
    for (const d of [1, -1]) l.push({ k: 'box', x: Math.cos(a) * r * d, y, z: Math.sin(a) * r * d, w: 0.7, h: 3, d: 0.7 })
  }
  return l
}

export const INTELS: Record<string, Intel> = {
  grater: {
    name: 'The Tower of a Thousand Windows',
    tag: 'Found: in the reeds by the mill at Millbrook · 90 paces tall',
    guess: 'A tower of bright steel, four walls and no door. Each wall is cut with small windows, every one with a sharp sill. We counted 212 before the light failed. An archer could shoot from any of them, but no man has found a way to stand inside. There is a handle on the roof. We do not know who would carry it.',
    parts: [
      { k: 'box', x: 0, y: -6, z: 0, w: 46, h: 84, d: 30 },
      { k: 'box', x: 0, y: 37, z: 0, w: 48, h: 4, d: 32 }, { k: 'box', x: 0, y: -48, z: 0, w: 50, h: 4, d: 34 },
      ...windows(4, 7, 42, true, 15), ...windows(4, 7, 42, true, -15), ...windows(2, 5, 26, false, 23), ...windows(2, 5, 26, false, -23),
      { k: 'box', x: -16, y: 46, z: 0, w: 3, h: 16, d: 6 }, { k: 'box', x: 16, y: 46, z: 0, w: 3, h: 16, d: 6 }, { k: 'box', x: 0, y: 55, z: 0, w: 35, h: 3, d: 7 },
    ],
  },
  peg: {
    name: 'The Great Jaw',
    tag: 'Found: on the road below Thornwick · 70 paces long',
    guess: 'Two beams of good beech, held together by a coil of steel as thick as my arm. Squeeze one end and the other opens, or so the smith says. Eleven men squeezed. It is plainly a trap for a very large hand. We set it at the gate, with bread for bait. In the morning the bread was gone and a goat was asleep on the trap.',
    parts: [
      { k: 'box', x: -8, y: 0, z: 0, w: 9, h: 100, d: 14 }, { k: 'box', x: 8, y: 0, z: 0, w: 9, h: 100, d: 14 },
      { k: 'ring', x: 0, y: 8, z: -6, r: 7, t: 1.6, axis: 'z' }, { k: 'ring', x: 0, y: 8, z: -2, r: 7, t: 1.6, axis: 'z' }, { k: 'ring', x: 0, y: 8, z: 2, r: 7, t: 1.6, axis: 'z' }, { k: 'ring', x: 0, y: 8, z: 6, r: 7, t: 1.6, axis: 'z' },
      { k: 'box', x: 0, y: 14, z: 9, w: 28, h: 3, d: 3 }, { k: 'box', x: 0, y: 14, z: -9, w: 28, h: 3, d: 3 },
      { k: 'box', x: 0, y: -40, z: 0, w: 4, h: 4, d: 14 },
    ],
  },
  whisk: {
    name: 'The Open Cage',
    tag: 'Found: in the barley, by the high road · 80 paces long',
    guess: 'A cage of polished wire, round at the top and drawn to a handle below. It would hold six prisoners standing. I ordered it tried, and the prisoner walked out between the bars. He was asked to go back in, and did, and walked out again. I conclude that it was made for larger prisoners. There was egg on it.',
    parts: [
      ...[0, 1, 2, 3].flatMap(i => wire((i / 4) * Math.PI)),
      { k: 'cyl', x: 0, y: -2, z: 0, r: 5, h: 8 }, { k: 'cyl', x: 0, y: -30, z: 0, r: 5.5, h: 50 }, { k: 'sphere', x: 0, y: -56, z: 0, r: 5 }, { k: 'ring', x: 0, y: -64, z: 0, r: 4.5, t: 1, axis: 'z' },
    ],
  },
  bottlecap: {
    name: 'The Toothed Shield',
    tag: 'Found: under the east wall of Harrow Hall · 30 paces across',
    guess: 'A round shield of painted steel with twenty-one teeth about the rim, all bent the same way. There is no strap for the arm. One side is dented in the middle, as by a lever. The inside is lined with something soft, and smells faintly of fruit. The champion who bore it must have been a giant, and must have been thirsty.',
    parts: [
      { k: 'cyl', x: 0, y: 6, z: 0, r: 40, h: 5, r2: 36 }, { k: 'ring', x: 0, y: -8, z: 0, r: 45, t: 1.5 }, { k: 'cyl', x: 0, y: 1, z: 0, r: 30, h: 2 },
      ...Array.from({ length: 21 }, (_, i): Part => { const a = (i / 21) * Math.PI * 2; return { k: 'cyl', x: Math.cos(a) * 43, y: -2, z: Math.sin(a) * 43, r: 4.6, h: 13, r2: 2.4 } }),
    ],
  },
}
