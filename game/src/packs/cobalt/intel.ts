// COBALT & CRIMSON: the Intel file. Each piece of intel is a blueprint of one piece of old Earth junk (built from
// simple solid parts, drawn as a wireframe you can spin), the name the colony gave it, and the survey team's notes.
// The joke is that they are sure what it is and they are wrong: played completely straight, never naming the real thing.
// A map names its intel in the map lab (Mission tab), and the object itself lies on that map as scenery (a prop in
// props.ts under the same key). The tag says where: the map's place name and sector. Beating that map with all three
// medals opens the file on the Intel sheet.
// Units: the object's own size in blueprint units (about 100 across); y points up.

/** A solid part of an object. Axes: an `axis` part is laid along that axis. */
export type Part =
  | { k: 'box'; x: number; y: number; z: number; w: number; h: number; d: number }
  | { k: 'cyl'; x: number; y: number; z: number; r: number; h: number; axis?: 'x' | 'y' | 'z'; r2?: number }
  | { k: 'sphere'; x: number; y: number; z: number; r: number }
  | { k: 'ring'; x: number; y: number; z: number; r: number; t: number; axis?: 'x' | 'y' | 'z' }

export interface Intel {
  /** the file's code name, like "OBJECT KETTLE" */
  name: string
  /** the survey team's notes: what the scientists measured, and what they make of it (a short paragraph) */
  guess: string
  /** a short plain-words line stamped under the drawing, like "FOUND: SOUTH DUNES" */
  tag: string
  parts: Part[]
}

export const INTELS: Record<string, Intel> = {
  toaster: {
    name: 'OBJECT TWIN GATE',
    tag: 'FOUND: CRASH SITE · SECTOR B1 · OLD EARTH',
    guess: 'A chrome shrine with two narrow gates in the roof. Offerings were lowered in by a lever on the side, held in darkness for about two minutes, then returned to the faithful changed. The floor is deep in burnt crumbs, so the rite was performed daily, most likely at dawn. A dial runs from 1 to 6. We believe it measures devotion.',
    parts: [
      { k: 'box', x: 0, y: 0, z: 0, w: 70, h: 44, d: 38 },
      { k: 'box', x: 0, y: 16, z: -8, w: 54, h: 12, d: 7 },
      { k: 'box', x: 0, y: 16, z: 8, w: 54, h: 12, d: 7 },
      { k: 'box', x: 38, y: 10, z: 0, w: 7, h: 5, d: 14 },
      { k: 'cyl', x: 37, y: -10, z: 0, r: 6, h: 4, axis: 'x' },
      { k: 'cyl', x: -27, y: -25, z: 13, r: 3, h: 6 },
      { k: 'cyl', x: 27, y: -25, z: 13, r: 3, h: 6 },
      { k: 'cyl', x: -27, y: -25, z: -13, r: 3, h: 6 },
      { k: 'cyl', x: 27, y: -25, z: -13, r: 3, h: 6 },
    ],
  },
  duck: {
    name: 'OBJECT SEA HUNTER',
    tag: 'FOUND: FUEL DEPOT · SECTOR B4 · OLD EARTH',
    guess: 'Scale model of an apex predator of old Earth. The bright hide warned off rivals, and at full size the broad orange jaw could take a man at the waist. It is hollow and rides high in water, so it hunted from the surface. Pressed firmly, it gives a single piercing cry. Most were recovered from washrooms, where we assume they stood guard.',
    parts: [
      { k: 'sphere', x: -6, y: -12, z: 0, r: 27 },
      { k: 'sphere', x: 14, y: 24, z: 0, r: 17 },
      { k: 'cyl', x: 35, y: 21, z: 0, r: 8, h: 14, axis: 'x', r2: 3 },
      { k: 'sphere', x: 24, y: 30, z: 9, r: 2.5 },
      { k: 'sphere', x: 24, y: 30, z: -9, r: 2.5 },
      { k: 'cyl', x: -36, y: 0, z: 0, r: 3, h: 16, axis: 'x', r2: 10 },
      { k: 'ring', x: -8, y: -8, z: 25, r: 11, t: 2.5, axis: 'z' },
      { k: 'ring', x: -8, y: -8, z: -25, r: 11, t: 2.5, axis: 'z' },
    ],
  },
  cone: {
    name: 'OBJECT CROWN',
    tag: 'FOUND: MAIN FOUNDRY · SECTOR A2 · OLD EARTH',
    guess: 'Ceremonial headdress of the highest rank. Old records show whole roads closed wherever one was set down, and drivers waiting for hours without complaint. No other object commanded such obedience. It is heavy, badly balanced and open at the top, so the wearer rarely moved. The pale bands blaze when light strikes them, so that all might look away.',
    parts: [
      { k: 'box', x: 0, y: -38, z: 0, w: 62, h: 6, d: 62 },
      { k: 'cyl', x: 0, y: 2, z: 0, r: 23, h: 74, r2: 5 },
      { k: 'ring', x: 0, y: -8, z: 0, r: 18, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 10, z: 0, r: 13, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 39, z: 0, r: 5, t: 1.5, axis: 'y' },
    ],
  },
  gnome: {
    name: 'OBJECT FIRST GOVERNOR',
    tag: 'FOUND: LAST BEACON · SECTOR C2 · OLD EARTH',
    guess: 'Portrait statue of a head of state, in painted clay and true to life. He stood a little under knee height. The red cap marks his office and the beard his long rule. Statues like this one guarded homes across every continent, always out of doors, always facing the road. No portrait shows him angry. We have found no record of anyone voting against him.',
    parts: [
      { k: 'cyl', x: 0, y: -42, z: 0, r: 24, h: 6 },
      { k: 'cyl', x: 0, y: -20, z: 0, r: 20, h: 38, r2: 13 },
      { k: 'ring', x: 0, y: -18, z: 0, r: 19, t: 2, axis: 'y' },
      { k: 'sphere', x: 0, y: 8, z: 0, r: 13 },
      { k: 'sphere', x: 0, y: 8, z: 13, r: 3 },
      { k: 'cyl', x: 0, y: -6, z: 11, r: 2, h: 20, r2: 9 },
      { k: 'cyl', x: 0, y: 33, z: 0, r: 15, h: 36, r2: 1 },
      { k: 'sphere', x: -21, y: -14, z: 4, r: 5 },
      { k: 'sphere', x: 21, y: -14, z: 4, r: 5 },
      { k: 'box', x: -9, y: -37, z: 14, w: 12, h: 8, d: 18 },
      { k: 'box', x: 9, y: -37, z: 14, w: 12, h: 8, d: 18 },
    ],
  },
}
