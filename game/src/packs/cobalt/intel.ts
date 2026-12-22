// KHAKI & OLIVE: the Intel file. Each piece of intel is a blueprint of one wrong-sized everyday object (built from
// simple solid parts, drawn as a wireframe you can spin), a code name, and the khaki survey team's notes on it: what
// the scientists measured and what they make of it, never naming what it really is.
// A map names its intel in the map lab (Mission tab), and the object itself lies on that map as scenery (a prop in
// data/props.ts under the same key; the map lab places it when you pick the intel). The tag says where: the map's
// place name and sector. Beating that map with all three medals opens the file on the Intel sheet.
// Units: the object's own size in blueprint units (about 100 across); y points up. Played straight: the text never jokes.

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

export const INTELS: Record<string, Intel> = {}
