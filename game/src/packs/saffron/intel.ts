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
  strainer: {
    name: 'The Lantern of a Saint',
    tag: 'Found: hanging in the Hollow Oak · 60 paces tall, with its chain',
    guess: 'A vessel of pierced silver in the shape of an acorn, on a chain. It opens at the waist. Such holes are for letting out light, and I count more than three hundred, so the saint was a bright one. We lit a fire inside it and the wood was full of stars. By morning the fire was out, and the ashes smelled of nothing I know. Leaves, perhaps. Very old leaves.',
    parts: [
      { k: 'sphere', x: 0, y: -12, z: 0, r: 30 }, { k: 'ring', x: 0, y: 6, z: 0, r: 31, t: 2.6 }, { k: 'cyl', x: 0, y: 20, z: 0, r: 27, h: 22, r2: 9 }, { k: 'sphere', x: 0, y: -44, z: 0, r: 3 },
      ...Array.from({ length: 48 }, (_, i): Part => { const y = -36 + Math.floor(i / 12) * 11, r = Math.sqrt(Math.max(0, 900 - (y + 12) ** 2)) + 0.5, a = ((i % 12) + (Math.floor(i / 12) % 2) / 2) * (Math.PI / 6); return { k: 'sphere', x: Math.cos(a) * r, y, z: Math.sin(a) * r, r: 1.7 } }),
      ...[0, 1, 2, 3, 4].map((i): Part => ({ k: 'ring', x: 0, y: 35 + i * 7.6, z: 0, r: 4.4, t: 1, axis: i % 2 ? 'x' : 'z' })),
    ],
  },
  thimble: {
    name: 'The Helm of the Round-Headed King',
    tag: 'Found: in the moss at Lantern Dell · 25 paces tall',
    guess: 'A helm of brass without eye-holes, so the king who wore it was led into battle, or was very brave. The dents stand in perfect rows. I have read of heavy blows, but never of such tidy ones. Nine men stood inside it out of the rain and were glad of it. One struck it with his spoon, and all nine are deaf until Thursday.',
    parts: [
      { k: 'cyl', x: 0, y: -4, z: 0, r: 40, h: 72, r2: 30 }, { k: 'sphere', x: 0, y: 32, z: 0, r: 29 }, { k: 'ring', x: 0, y: -40, z: 0, r: 41, t: 3 }, { k: 'ring', x: 0, y: -30, z: 0, r: 39, t: 1 },
      ...Array.from({ length: 64 }, (_, i): Part => { const row = Math.floor(i / 16), y = -20 + row * 13, r = 38 - row * 2, a = ((i % 16) + (row % 2) / 2) * (Math.PI / 8); return { k: 'sphere', x: Math.cos(a) * r, y, z: Math.sin(a) * r, r: 2 } }),
    ],
  },
  safetypin: {
    name: 'The Bow That Draws Itself',
    tag: "Found: behind the bowyer's yard · 110 paces long",
    guess: 'The finest work in the yard, and no bowyer will own to it. One long steel stave, bent upon itself in a coil, so that it is always drawn and never tires. The point is excellent. When it is not wanted, the point is put to bed in a small steel house, and harms nobody. I pricked my thumb in the king\'s service. The page is a little marked.',
    parts: [
      { k: 'box', x: 14, y: 0, z: 0, w: 4, h: 104, d: 4 }, ...Array.from({ length: 13 }, (_, i): Part => ({ k: 'box', x: 6 - i * 2.6, y: -46 + i * 7.4, z: 0, w: 4.4, h: 8.4, d: 3.4 })), { k: 'cyl', x: -28, y: 52, z: 0, r: 2, h: 14, r2: 0.2 },
      { k: 'ring', x: 9, y: -56, z: -3, r: 7, t: 1.8, axis: 'z' }, { k: 'ring', x: 9, y: -56, z: 1, r: 7, t: 1.8, axis: 'z' },
      { k: 'box', x: 5, y: 56, z: 0, w: 26, h: 12, d: 12 }, { k: 'box', x: 6, y: 46, z: 5, w: 24, h: 10, d: 2 }, { k: 'box', x: 6, y: 46, z: -5, w: 24, h: 10, d: 2 },
    ],
  },
  marble: {
    name: 'The Frozen Storm',
    tag: 'Found: in a hole behind Wolfpit, twelve feet deep · 30 paces across',
    guess: 'A ball of ice that does not melt, perfectly round, with a storm of red and gold shut up inside it. It lay at the end of a long furrow through the trees. I take it that it fell from the sky and rolled. There are more furrows, and they all begin in the direction of the violet king. I asked the captain what it would do to a wall. He asked me to stop writing.',
    parts: [
      { k: 'sphere', x: 0, y: 0, z: 0, r: 46 },
      ...[0, 1, 2].flatMap(j => Array.from({ length: 22 }, (_, i): Part => { const p = i / 21, a = p * 4.4 + (j * Math.PI * 2) / 3, r = Math.sin(p * Math.PI) * 24; return { k: 'box', x: Math.cos(a) * r, y: -40 + p * 80, z: Math.sin(a) * r, w: 6, h: 4, d: 6 } })),
    ],
  },
  corkscrew: {
    name: 'The Stair With No Steps',
    tag: 'Found: on the ledge above Goat Stair · 60 paces tall',
    guess: 'A winding stair of good steel, without a single step. It goes five times round nothing at all and ends in a point. I sent a page up it. He came down faster than he went, and has asked for other work. The builder laid a stout beam across the top, to lean on after the climb, I suppose. The whole stair smells of wine, and that explains the builder.',
    parts: [
      ...Array.from({ length: 84 }, (_, i): Part => { const p = i / 83, a = p * Math.PI * 10, r = 10 * Math.min(1, (1 - p) * 7); return { k: 'box', x: Math.cos(a) * r, y: 14 - p * 74, z: Math.sin(a) * r, w: 4.4, h: 3.4, d: 4.4 } }),
      { k: 'cyl', x: 0, y: 28, z: 0, r: 3.4, h: 30 }, { k: 'ring', x: 0, y: 34, z: 0, r: 5, t: 1.6 },
      { k: 'box', x: 0, y: 50, z: 0, w: 66, h: 13, d: 13 }, { k: 'box', x: -35, y: 50, z: 0, w: 5, h: 10, d: 10 }, { k: 'box', x: 35, y: 50, z: 0, w: 5, h: 10, d: 10 },
    ],
  },
  ruler: {
    name: 'The Counted Bridge',
    tag: 'Found: by the ravine at Two Bridges · 130 paces long',
    guess: 'A bridge of one plank, and very straight. Every pace is marked and numbered, so that an army may know at any moment how much of it has crossed. Along one side the count goes to twelve. Along the other it goes to thirty, in smaller and more quarrelsome paces. Two kings built it, I think, and did not speak. There is a hole at one end. I walked round it.',
    parts: [
      { k: 'box', x: 0, y: 0, z: 0, w: 26, h: 124, d: 5 }, { k: 'ring', x: 0, y: 55, z: 3, r: 4, t: 1.2, axis: 'z' },
      ...Array.from({ length: 45 }, (_, i): Part => { const l = i % 4 ? 4 : 9; return { k: 'box', x: -13 + l / 2, y: -58 + i * 2.55, z: 3, w: l, h: 0.7, d: 0.7 } }),
      ...Array.from({ length: 29 }, (_, i): Part => { const l = i % 5 ? 3.4 : 7; return { k: 'box', x: 13 - l / 2, y: -58 + i * 3.95, z: 3, w: l, h: 0.7, d: 0.7 } }),
    ],
  },
  candle: {
    name: 'The Striped Tower',
    tag: 'Found: under the Crow Beacon · 45 paces tall',
    guess: 'A slender tower of wax, white, with a pink stripe that goes round it from the ground to the roof. One black rope stands out of the top. It has been a beacon, for one side has run, but it burned only a moment. Then somebody put it out all at once, as if with a great wind, and I believe there was cheering. The foundations are sugar. I have tasted them twice, for the record.',
    parts: [
      { k: 'cyl', x: 0, y: -4, z: 0, r: 10, h: 92 }, { k: 'cyl', x: 0, y: 44, z: 0, r: 9, h: 5, r2: 5 }, { k: 'cyl', x: 0, y: 51, z: 0, r: 1.3, h: 12 }, { k: 'box', x: 1.6, y: 57, z: 0, w: 3.4, h: 2.4, d: 2.4 },
      ...Array.from({ length: 76 }, (_, i): Part => { const p = i / 75, a = p * Math.PI * 9; return { k: 'box', x: Math.cos(a) * 9.8, y: -48 + p * 88, z: Math.sin(a) * 9.8, w: 4, h: 5.4, d: 4 } }),
      { k: 'sphere', x: 9, y: 34, z: 5, r: 2.8 }, { k: 'cyl', x: 9, y: 39, z: 5, r: 1.8, h: 10 }, { k: 'sphere', x: 10, y: 24, z: -3, r: 2.2 }, { k: 'cyl', x: 10, y: 33, z: -3, r: 1.4, h: 18 },
      { k: 'cyl', x: 0, y: -53, z: 0, r: 24, h: 7, r2: 20 },
    ],
  },
  padlock: {
    name: 'The Gate That Lost Its Castle',
    tag: "Found: in the snow below Eagle's Gate · 35 paces tall",
    guess: 'A gatehouse of solid brass under a high steel arch. The arch goes into the gatehouse on both sides and will not come out of either, so nobody may pass, and there is nothing behind it to pass into. The keyhole is as tall as a child. I looked through it and saw no castle. I called out, and somebody very small called back. The fault is not ours. We have taken the wrong gate, my lord, or the right one, very late.',
    parts: [
      { k: 'box', x: 0, y: -22, z: 0, w: 72, h: 56, d: 24 }, { k: 'box', x: 0, y: 7, z: 0, w: 66, h: 4, d: 20 }, { k: 'box', x: 0, y: -51, z: 0, w: 66, h: 4, d: 20 },
      { k: 'cyl', x: -22, y: 18, z: 0, r: 5, h: 24 }, { k: 'cyl', x: 22, y: 18, z: 0, r: 5, h: 24 },
      ...Array.from({ length: 17 }, (_, i): Part => { const a = (i / 16) * Math.PI; return { k: 'sphere', x: Math.cos(a) * 22, y: 30 + Math.sin(a) * 22, z: 0, r: 5 } }),
      { k: 'ring', x: 0, y: -18, z: 12, r: 6, t: 1.6, axis: 'z' }, { k: 'box', x: 0, y: -31, z: 12, w: 6, h: 17, d: 2 },
      ...[[-30, 0], [30, 0], [-30, -44], [30, -44]].map(([x, y]): Part => ({ k: 'sphere', x, y, z: 12, r: 2 })),
    ],
  },
  doorkey: {
    name: 'The Standard of the Three Teeth',
    tag: 'Found: outside the walls, before the Three Gates · 110 paces long',
    guess: 'A battle standard, cast whole in brass, with a ring at the top for ribbons and a flag of metal at the foot. The flag is cut into teeth, no two alike, which must be the arms of a very old family. It was too heavy to raise, so forty men carried it before the army and it got stuck in the ground. We turned it to pull it out. Something went click, a long way down.',
    parts: [
      { k: 'ring', x: 0, y: 38, z: 0, r: 20, t: 4, axis: 'z' }, { k: 'cyl', x: 0, y: 14, z: 0, r: 6, h: 4 }, { k: 'cyl', x: 0, y: -22, z: 0, r: 4, h: 72 }, { k: 'cyl', x: 0, y: 8, z: 0, r: 5.4, h: 3 },
      { k: 'box', x: 10, y: -47, z: 0, w: 14, h: 6, d: 4 }, { k: 'box', x: 8, y: -40, z: 0, w: 9, h: 5, d: 4 }, { k: 'box', x: 11, y: -33, z: 0, w: 16, h: 5, d: 4 },
    ],
  },
  saltshaker: {
    name: 'The Tower Where It Snows',
    tag: 'Found: behind the Guild Yard, at Market Cross · 50 paces tall',
    guess: 'A watchtower of thick glass under a dome of steel. The dome has nine holes, for nine lookouts, and it has been snowing inside for some time. The snow does not melt. I tasted it, as is my duty. It improves an egg. Turned on its head, the tower snows on everything beneath it, and I can find no other use for it in war.',
    parts: [
      { k: 'cyl', x: 0, y: -14, z: 0, r: 20, h: 60, r2: 15 }, { k: 'cyl', x: 0, y: -26, z: 0, r: 17, h: 34, r2: 15 }, { k: 'cyl', x: 0, y: 19, z: 0, r: 17, h: 8 }, { k: 'cyl', x: 0, y: 27, z: 0, r: 16, h: 8, r2: 12 }, { k: 'cyl', x: 0, y: 33, z: 0, r: 12, h: 5, r2: 5 },
      ...Array.from({ length: 8 }, (_, i): Part => { const a = (i / 8) * Math.PI * 2; return { k: 'cyl', x: Math.cos(a) * 9, y: 35, z: Math.sin(a) * 9, r: 1.3, h: 1.6 } }), { k: 'cyl', x: 0, y: 36.6, z: 0, r: 1.3, h: 1.6 },
    ],
  },
  eggtimer: {
    name: 'The Prison for Sand',
    tag: 'Found: in the field below the breach · 60 paces tall',
    guess: 'Two cells of glass, one above the other, with a passage between them so narrow that only one prisoner may pass at a time. All the prisoners are sand. I watched them escape into the lower cell. It took three minutes. I turned the prison over and they escaped again. I have now been here since supper, and I begin to think that they are guarding me.',
    parts: [
      { k: 'cyl', x: 0, y: 42, z: 0, r: 26, h: 5 }, { k: 'cyl', x: 0, y: -42, z: 0, r: 26, h: 5 }, ...[0, 1, 2].map((i): Part => { const a = (i / 3) * Math.PI * 2 + 0.5; return { k: 'cyl', x: Math.cos(a) * 22, y: 0, z: Math.sin(a) * 22, r: 2, h: 80 } }),
      { k: 'sphere', x: 0, y: 20, z: 0, r: 17 }, { k: 'sphere', x: 0, y: -20, z: 0, r: 17 }, { k: 'cyl', x: 0, y: 0, z: 0, r: 2.4, h: 10 }, { k: 'cyl', x: 0, y: -30, z: 0, r: 13, h: 7, r2: 6 }, { k: 'cyl', x: 0, y: 13, z: 0, r: 13, h: 7, r2: 14 },
    ],
  },
  rook: {
    name: 'The Keep, Before It Was Built',
    tag: 'Found: under the second wall of Crown Keep · 40 paces tall',
    guess: 'It is this keep. It has the same round wall, the same six battlements and the same foot. I have compared them stone by stone. But the masons say that it is far older than the keep, and that it was carved from a single piece. So somebody made the keep first, small, and then somebody made it large. I asked the masons who. They looked up at the sky, and went back to work.',
    parts: [
      { k: 'cyl', x: 0, y: -44, z: 0, r: 27, h: 8 }, { k: 'cyl', x: 0, y: -36, z: 0, r: 24, h: 7, r2: 18 }, { k: 'cyl', x: 0, y: -6, z: 0, r: 16, h: 54, r2: 13 }, { k: 'ring', x: 0, y: 21, z: 0, r: 15, t: 2 }, { k: 'cyl', x: 0, y: 28, z: 0, r: 16, h: 12, r2: 20 },
      ...Array.from({ length: 6 }, (_, i): Part => { const a = (i / 6) * Math.PI * 2; return { k: 'box', x: Math.cos(a) * 16, y: 39, z: Math.sin(a) * 16, w: 9, h: 10, d: 9 } }),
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
