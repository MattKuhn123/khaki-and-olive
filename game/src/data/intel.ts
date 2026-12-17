// KHAKI & OLIVE: the Intel file. Each piece of intel is a blueprint of one wrong-sized everyday object (built from
// simple solid parts, drawn as a wireframe you can spin), a code name, and what the Khaki THINK it is.
// A map names its intel in the map lab (Mission tab); beating that map with all three medals opens it on the Intel sheet.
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
  /** what the Khaki think it is: a short paragraph in the field officer's voice */
  guess: string
  /** a short plain-words line stamped under the drawing, like "FOUND: SOUTH DUNES" */
  tag: string
  parts: Part[]
}

export const INTELS: Record<string, Intel> = {
  spoon: {
    name: 'OBJECT CISTERN',
    tag: 'FOUND: NORTH MARSH · 90 YARDS LONG',
    guess: 'Heavy cylindrical cistern with a long intake stem and a wide open basin at the top. Set on a footing of flat plate and rim, it is built to hold a great deal of water under pressure. Likely a reservoir feed for the eastern pumping run. Treat as a fixed position and keep clear of its open mouth.',
    parts: [
      { k: 'box', x: 0, y: -8, z: 0, w: 6, h: 70, d: 3 },
      { k: 'cyl', x: 0, y: -46, z: 0, r: 6, h: 8 },
      { k: 'sphere', x: 0, y: 42, z: 0, r: 16 },
      { k: 'ring', x: 0, y: 42, z: 0, r: 16, t: 1.5, axis: 'y' },
    ],
  },
  thumbtack: {
    name: 'OBJECT BOLLARD',
    tag: 'FOUND: RIVER LANDING · 60 YARDS WIDE',
    guess: 'Broad round post with a flat cap, anchored by a short tapered spike driven into the ground. The cap is wide enough for a vehicle to strike and stop against. Probably a mooring bollard for a river landing or a barrier stake at a crossing. Mark it on the map and do not engage the cap directly.',
    parts: [
      { k: 'cyl', x: 0, y: 20, z: 0, r: 30, h: 6 },
      { k: 'cyl', x: 0, y: -2, z: 0, r: 4, h: 40 },
      { k: 'cyl', x: 0, y: -34, z: 0, r: 0.5, h: 24, r2: 4 },
    ],
  },
  pencil: {
    name: 'OBJECT GANTRY',
    tag: 'FOUND: HIGH RIDGE · 120 YARDS TALL',
    guess: 'Tall tapering shaft on a squared core, with a short banded collar and a flat cap at one end and a sharpened point at the other. The structure carries a signal line up the ridge. Probably a radio mast base or a survey tower, set on its own footing. Its point end faces the open ground, so treat it as a sighting marker.',
    parts: [
      { k: 'cyl', x: 0, y: 0, z: 0, r: 10, h: 100, axis: 'y' },
      { k: 'cyl', x: 0, y: 57, z: 0, r: 10, h: 14, axis: 'y' },
      { k: 'ring', x: 0, y: 50, z: 0, r: 10.5, t: 2, axis: 'y' },
      { k: 'cyl', x: 0, y: -56, z: 0, r: 1, h: 12, axis: 'y', r2: 10 },
      { k: 'sphere', x: 0, y: -64, z: 0, r: 2 },
    ],
  },
  mug: {
    name: 'OBJECT KILN',
    tag: 'FOUND: CANAL BANK · 130 YARDS ACROSS',
    guess: 'Hollow round drum with a thick outer wall and a smaller inner liner, open at the top and sealed at the base. A single loop is fixed to one side for hauling. Probably a kiln or a pressure vessel for the signal works. Do not approach the open top until the area is swept.',
    parts: [
      { k: 'cyl', x: 0, y: 0, z: 0, r: 35, h: 70 },
      { k: 'cyl', x: 0, y: 3, z: 0, r: 31, h: 64 },
      { k: 'ring', x: 0, y: 35, z: 0, r: 35, t: 1, axis: 'y' },
      { k: 'ring', x: 40, y: 0, z: 0, r: 14, t: 4, axis: 'z' },
      { k: 'ring', x: 0, y: -35, z: 0, r: 35, t: 1, axis: 'y' },
    ],
  },
  key: {
    name: 'OBJECT WINCH',
    tag: 'FOUND: SLUICE ROAD · 100 YARDS LONG',
    guess: 'Long narrow shaft with a round eye at the head and a stepped set of teeth cut into the lower end. The teeth match a mechanism on the far lock gate. Probably a winch handle or a sluice gate lever, held upright and worked by hand. Report any movement at the eye, which may be under tension.',
    parts: [
      { k: 'box', x: 0, y: 0, z: 0, w: 8, h: 80, d: 6 },
      { k: 'ring', x: 0, y: 52, z: 0, r: 14, t: 4, axis: 'z' },
      { k: 'box', x: 9, y: -28, z: 0, w: 10, h: 6, d: 6 },
      { k: 'box', x: 9, y: -18, z: 0, w: 10, h: 8, d: 6 },
    ],
  },
  clothespin: {
    name: 'OBJECT TRELLIS',
    tag: 'FOUND: WEST SCRUB · 90 YARDS TALL',
    guess: 'Two upright members joined at the top by a coiled spring pivot, with their lower ends set apart to grip. The frame is light but very stiff under load. Probably a trellis support or a pair of gate posts set in the scrub, with the spring holding the tops together. Keep both posts in view and advance only on the spring side.',
    parts: [
      { k: 'box', x: -18, y: 0, z: 0, w: 8, h: 90, d: 14 },
      { k: 'box', x: 18, y: 0, z: 0, w: 8, h: 90, d: 14 },
      { k: 'ring', x: 0, y: 10, z: 0, r: 16, t: 2, axis: 'x' },
      { k: 'cyl', x: 0, y: 10, z: 0, r: 2, h: 40, axis: 'x' },
    ],
  },
  fork: {
    name: 'OBJECT CATWALK',
    tag: 'FOUND: RIDGE TOP · 120 YARDS HIGH',
    guess: 'A long upright stem ends in a crossbar carrying four evenly spaced prongs that point away from the stem. The prongs are equal in length and braced at the root. Probably a catwalk frame or a radar gantry for the upper ridge, the four legs spreading the load. Do not climb the crossbar; its spacing is too wide to trust.',
    parts: [
      { k: 'box', x: 0, y: -20, z: 0, w: 8, h: 80, d: 4 },
      { k: 'box', x: 0, y: 26, z: 0, w: 30, h: 12, d: 4 },
      { k: 'box', x: -9, y: 44, z: 0, w: 4, h: 28, d: 4 },
      { k: 'box', x: -3, y: 44, z: 0, w: 4, h: 28, d: 4 },
      { k: 'box', x: 3, y: 44, z: 0, w: 4, h: 28, d: 4 },
      { k: 'box', x: 9, y: 44, z: 0, w: 4, h: 28, d: 4 },
    ],
  },
  screw: {
    name: 'OBJECT CAPSTAN',
    tag: 'FOUND: DOCK ROAD · 110 YARDS TALL',
    guess: 'A broad round cap sits on a long threaded shank, with a cross-cut recess on its top face and a bevelled point below. Ridged bands run down the shank at even intervals. Probably a hydraulic ram housing or an anchor bolt for a pier, set into the ground by turning it. Approach from the cap side only, and mark the point as the deep end.',
    parts: [
      { k: 'cyl', x: 0, y: 40, z: 0, r: 20, h: 10 },
      { k: 'box', x: 0, y: 46, z: 0, w: 30, h: 3, d: 4 },
      { k: 'cyl', x: 0, y: 0, z: 0, r: 6, h: 70 },
      { k: 'cyl', x: 0, y: -43, z: 0, r: 1, h: 16, r2: 6 },
      { k: 'ring', x: 0, y: -25, z: 0, r: 7, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: -10, z: 0, r: 7, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 5, z: 0, r: 7, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 20, z: 0, r: 7, t: 1.5, axis: 'y' },
    ],
  },
  spool: {
    name: 'OBJECT REACTOR',
    tag: 'FOUND: SOUTH DUNES · 80 YARDS ACROSS',
    guess: 'Two broad flanges clamp a short central drum, with a ribbed winding band between them and a small bore through the middle. The drum is sealed at both faces. Probably a fuel drum or a cable reel for the lower works, wound with line under load. Do not puncture or open the drum; winding is under tension.',
    parts: [
      { k: 'cyl', x: 0, y: 28, z: 0, r: 40, h: 4 },
      { k: 'cyl', x: 0, y: -28, z: 0, r: 40, h: 4 },
      { k: 'cyl', x: 0, y: 0, z: 0, r: 22, h: 52 },
      { k: 'ring', x: 0, y: 12, z: 0, r: 22, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: -12, z: 0, r: 22, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 30, z: 0, r: 7, t: 2, axis: 'y' },
    ],
  },
  paperclip: {
    name: 'OBJECT GRATING',
    tag: 'FOUND: LOWER MEADOW · 100 YARDS LONG',
    guess: 'A double loop sits above two parallel legs that run down to a small curl at the base. The loops are set on the same plane and the legs are equal in length. Probably a grating frame or a fence gate section, with the curl anchoring it to the ground. Keep the legs in sight; the frame is flexible and may spring.',
    parts: [
      { k: 'ring', x: 0, y: 36, z: 0, r: 24, t: 2.5, axis: 'z' },
      { k: 'ring', x: 0, y: 36, z: 0, r: 17, t: 2.5, axis: 'z' },
      { k: 'box', x: -20, y: -6, z: 0, w: 3, h: 80, d: 3 },
      { k: 'box', x: 20, y: -6, z: 0, w: 3, h: 80, d: 3 },
      { k: 'ring', x: 0, y: -40, z: 0, r: 20, t: 2.5, axis: 'z' },
    ],
  },
  nut: {
    name: 'OBJECT SOCKET',
    tag: 'FOUND: STEEL RING · 60 YARDS ACROSS',
    guess: 'Squat round block with flat faces top and bottom, and a bore cut straight through its centre. A raised ring sits on each face around the opening, and the bore walls run clean through. Probably a locking collar for a threaded shaft, holding the line under torque. Keep the bore clear and report any movement in the collar, which may still be under load.',
    parts: [
      { k: 'cyl', x: 0, y: 0, z: 0, r: 40, h: 20 },
      { k: 'cyl', x: 0, y: 0, z: 0, r: 24, h: 20 },
      { k: 'ring', x: 0, y: 10, z: 0, r: 24, t: 2, axis: 'y' },
      { k: 'ring', x: 0, y: -10, z: 0, r: 24, t: 2, axis: 'y' },
    ],
  },
  comb: {
    name: 'OBJECT HARROW',
    tag: 'FOUND: CAUSEWAY · 100 YARDS LONG',
    guess: 'Long flat bar with a row of narrow prongs hanging from one edge, spaced evenly along its length. The prongs are equal in length and set close enough to pass a fine cord between them. Probably a harrow head for working the causeway verges, dragged so the prongs catch loose material. Keep out of the gaps between the prongs; they are narrow enough to trap a boot.',
    parts: [
      { k: 'box', x: 0, y: 20, z: 0, w: 90, h: 12, d: 10 },
      { k: 'box', x: -40, y: -6, z: 0, w: 3, h: 40, d: 4 },
      { k: 'box', x: -30, y: -6, z: 0, w: 3, h: 40, d: 4 },
      { k: 'box', x: -20, y: -6, z: 0, w: 3, h: 40, d: 4 },
      { k: 'box', x: -10, y: -6, z: 0, w: 3, h: 40, d: 4 },
      { k: 'box', x: 0, y: -6, z: 0, w: 3, h: 40, d: 4 },
      { k: 'box', x: 10, y: -6, z: 0, w: 3, h: 40, d: 4 },
      { k: 'box', x: 20, y: -6, z: 0, w: 3, h: 40, d: 4 },
      { k: 'box', x: 30, y: -6, z: 0, w: 3, h: 40, d: 4 },
      { k: 'box', x: 40, y: -6, z: 0, w: 3, h: 40, d: 4 },
    ],
  },
  dice: {
    name: 'OBJECT BUNKER',
    tag: 'FOUND: STEEL PASS · 60 YARDS WIDE',
    guess: 'Solid square block with sharp edges, each face marked with small raised studs set in fixed patterns. A ring is set around the centre of the front face. Probably a marker block used to pass counts and signals across the pass. Watch the top face most closely: a change in its studs means the line has shifted, so hold fire until it settles.',
    parts: [
      { k: 'box', x: 0, y: 0, z: 0, w: 60, h: 60, d: 60 },
      { k: 'sphere', x: 0, y: 0, z: 31, r: 4 },
      { k: 'ring', x: 0, y: 0, z: 31, r: 16, t: 1.5, axis: 'z' },
      { k: 'sphere', x: -14, y: 31, z: -14, r: 4 },
      { k: 'sphere', x: 14, y: 31, z: 14, r: 4 },
      { k: 'sphere', x: 31, y: 14, z: -14, r: 4 },
      { k: 'sphere', x: 31, y: 0, z: 0, r: 4 },
      { k: 'sphere', x: 31, y: -14, z: 14, r: 4 },
    ],
  },
  funnel: {
    name: 'OBJECT HOPPER',
    tag: 'FOUND: RAVINE FORD · 80 YARDS WIDE',
    guess: 'Wide open mouth tapering down into a narrow straight spout, with a reinforced lip around its top edge and a band marking the middle of the taper. A short foot sits at the base of the spout. Probably a channel head for the ford, collecting water and feeding it through the spout into a holding trough. Do not approach the wide mouth in flood; the spout runs fast and carries debris.',
    parts: [
      { k: 'cyl', x: 0, y: 20, z: 0, r: 8, h: 40, r2: 40 },
      { k: 'cyl', x: 0, y: -20, z: 0, r: 8, h: 40 },
      { k: 'ring', x: 0, y: 40, z: 0, r: 40, t: 2, axis: 'y' },
      { k: 'ring', x: 0, y: 20, z: 0, r: 24, t: 1, axis: 'y' },
      { k: 'ring', x: 0, y: -36, z: 0, r: 10, t: 1.5, axis: 'y' },
    ],
  },
  thimble: {
    name: 'OBJECT TURRET',
    tag: 'FOUND: HOUSE TO HOUSE · 50 YARDS',
    guess: 'Short squat cup with a rounded, closed crown and a flat rim at the open end. Three shallow pits are set into the sides. Probably an armoured cap for a sentry post or a small turret, with the pits marking fixing points. Approach from the rim side only, since the crown is sealed and the cap is hardened.',
    parts: [
      { k: 'cyl', x: 0, y: -6, z: 0, r: 26, h: 40 },
      { k: 'sphere', x: 0, y: 14, z: 0, r: 26 },
      { k: 'ring', x: 0, y: -26, z: 0, r: 26, t: 2, axis: 'y' },
      { k: 'sphere', x: 26, y: -6, z: 0, r: 2.5 },
      { k: 'sphere', x: 0, y: -14, z: 26, r: 2.5 },
      { k: 'sphere', x: -18, y: -2, z: -18, r: 2.5 },
    ],
  },
  hammer: {
    name: 'OBJECT RAM',
    tag: 'FOUND: MAIN BRIDGE · 110 YARDS LONG',
    guess: 'Long straight grip ending in a heavy blunt head squared off at one end, with a forked hook at the other that curves back toward the grip. A round cap closes the base of the grip. Probably a lever or pry bar for the bridge decking, with the hooked end used to lift fixings. Keep clear of the squared end; it carries load in one direction only.',
    parts: [
      { k: 'cyl', x: 0, y: -10, z: 0, r: 4, h: 96 },
      { k: 'box', x: 6, y: 40, z: 0, w: 40, h: 12, d: 12 },
      { k: 'box', x: -24, y: 50, z: 0, w: 10, h: 14, d: 6 },
      { k: 'box', x: -30, y: 58, z: 0, w: 6, h: 8, d: 6 },
      { k: 'cyl', x: 0, y: -60, z: 0, r: 5, h: 4 },
      { k: 'ring', x: 0, y: -40, z: 0, r: 5.5, t: 1.5, axis: 'y' },
    ],
  },
  dominoes: {
    name: 'OBJECT PALISADE',
    tag: 'FOUND: THE NARROWS · 90 YARDS LONG',
    guess: 'Three flat panels stand upright in a line, each with a dividing bar across its middle and set a short gap apart. The panels are the same size and the gaps are even. Probably a line of upright barriers across the Narrows, placed so that a push at one end carries down the whole row. Do not stand in the line; one strike would run its full length.',
    parts: [
      { k: 'box', x: -32, y: 0, z: 0, w: 12, h: 60, d: 30 },
      { k: 'box', x: -32, y: 0, z: 0, w: 13, h: 1.5, d: 30 },
      { k: 'box', x: 0, y: 0, z: 0, w: 12, h: 60, d: 30 },
      { k: 'box', x: 0, y: 0, z: 0, w: 13, h: 1.5, d: 30 },
      { k: 'box', x: 32, y: 0, z: 0, w: 12, h: 60, d: 30 },
      { k: 'box', x: 32, y: 0, z: 0, w: 13, h: 1.5, d: 30 },
    ],
  },
  flashlight: {
    name: 'OBJECT MONOLITH',
    tag: 'FOUND: THE FIELD · 130 YARDS LONG',
    guess: 'Long cylindrical structure lying flat, tapering to a broad glass-faced head with a bright ring set just behind the face. A raised control housing sits along one flank, and the tail is capped and sealed. Our best reading is that this is the objective every operation on this ground has been fighting over, and it must be secured intact. Approach from the tail only, and keep everyone off the face until it is secured.',
    parts: [
      { k: 'cyl', x: -18, y: 0, z: 0, r: 10, h: 88, axis: 'x' },
      { k: 'cyl', x: 44, y: 0, z: 0, r: 18, h: 36, axis: 'x', r2: 26 },
      { k: 'ring', x: 62, y: 0, z: 0, r: 26, t: 2, axis: 'x' },
      { k: 'cyl', x: 63, y: 0, z: 0, r: 22, h: 2, axis: 'x' },
      { k: 'cyl', x: -65, y: 0, z: 0, r: 12, h: 6, axis: 'x' },
      { k: 'box', x: -10, y: 0, z: 12, w: 16, h: 8, d: 8 },
      { k: 'ring', x: -40, y: 0, z: 0, r: 11, t: 1.5, axis: 'x' },
    ],
  },
}
