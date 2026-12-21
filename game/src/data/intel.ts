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

export const INTELS: Record<string, Intel> = {
  spoon: {
    name: 'OBJECT CISTERN',
    tag: 'FOUND: DRY WADI CROSSING · SECTOR A1 · 105 YARDS LONG',
    guess: 'One piece of stainless alloy, polished, with no weld, seam or rivet anywhere along it. The shallow bowl is a near-perfect ellipse, and the stem thins toward it to put the strength where the load would be. Hardness tests blunted three drill bits. The shape is made for scooping a liquid, but no vessel on this scale has ever been recorded.',
    parts: [
      { k: 'box', x: 0, y: -8, z: 0, w: 6, h: 70, d: 3 },
      { k: 'cyl', x: 0, y: -46, z: 0, r: 6, h: 8 },
      { k: 'sphere', x: 0, y: 42, z: 0, r: 16 },
      { k: 'ring', x: 0, y: 42, z: 0, r: 16, t: 1.5, axis: 'y' },
    ],
  },
  thumbtack: {
    name: 'OBJECT BOLLARD',
    tag: 'FOUND: ALPINE PASS · SECTOR C2 · 60 YARDS ACROSS',
    guess: 'A flat disc of red polymer set on a single steel spike driven straight down into the rock. Ground readings put the spike deep, with no footing and no cracking around the entry. The crown is dished, as if shaped to take pressure from above. Whatever drove it in did it in one stroke, and we cannot account for the force.',
    parts: [
      { k: 'cyl', x: 0, y: 20, z: 0, r: 30, h: 6 },
      { k: 'cyl', x: 0, y: -2, z: 0, r: 4, h: 40 },
      { k: 'cyl', x: 0, y: -34, z: 0, r: 0.5, h: 24, r2: 4 },
    ],
  },
  pencil: {
    name: 'OBJECT GANTRY',
    tag: 'FOUND: BAYOU CROSSING · SECTOR E4 · 75 YARDS LONG',
    guess: 'A six-sided shaft of wood under a coat of yellow lacquer, a rubber plug at one end held by a crimped metal band. The other end is cut to a cone around a core of pure graphite that leaves a dark streak on anything it touches. Ring counts say an ordinary tree, but no tree has ever grown this large. Wear on the point says it has been used.',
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
    tag: 'FOUND: RIVER BARGES · SECTOR E4 · 85 YARDS ACROSS',
    guess: 'Fired clay, glazed inside and out, with one loop handle fused to the wall. The bottom holds a dark dried residue: roasted plant matter and traces of sugar. Wall thickness is even to a fraction of an inch all the way round. By every test we have, it is a cup. We have no theory for who drinks from it.',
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
    tag: 'FOUND: CANAL TOWN · SECTOR D4 · 75 YARDS LONG',
    guess: 'Cast brass, worn smooth at the bow, with a straight shaft and a row of cut steps along one edge. The steps are cut to tight tolerances and match no lock, gate or vault on record. The hole in the bow has a ring of wear, as if it hung from something for years. The lock it fits must be bigger than anything we have built.',
    parts: [
      { k: 'box', x: 0, y: 0, z: 0, w: 8, h: 80, d: 6 },
      { k: 'ring', x: 0, y: 52, z: 0, r: 14, t: 4, axis: 'z' },
      { k: 'box', x: 9, y: -28, z: 0, w: 10, h: 6, d: 6 },
      { k: 'box', x: 9, y: -18, z: 0, w: 10, h: 8, d: 6 },
    ],
  },
  clothespin: {
    name: 'OBJECT TRELLIS',
    tag: 'FOUND: OIL FIELDS · SECTOR C5 · 130 YARDS LONG',
    guess: 'Two strips of plain hardwood held together by a coiled steel spring. The spring still holds its load: four men on a lever could not open the jaws more than an inch. The jaws are notched to grip something thin and soft. Fibres pulled from the notch are woven cloth, the threads thick enough to see from across a road.',
    parts: [
      { k: 'box', x: -18, y: 0, z: 0, w: 8, h: 90, d: 14 },
      { k: 'box', x: 18, y: 0, z: 0, w: 8, h: 90, d: 14 },
      { k: 'ring', x: 0, y: 10, z: 0, r: 16, t: 2, axis: 'x' },
      { k: 'cyl', x: 0, y: 10, z: 0, r: 2, h: 40, axis: 'x' },
    ],
  },
  fork: {
    name: 'OBJECT CATWALK',
    tag: 'FOUND: MINEFIELD · SECTOR F4 · 145 YARDS LONG',
    guess: 'One piece of stainless steel: a long handle widening to a flat head that splits into four even tines. Every edge is rounded and polished, and no casting seam survives. Residue between the tines tests as cooked starch and animal fat. The proportions match the forks in our own mess kits almost exactly, many times over.',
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
    tag: 'FOUND: VILLAGE · SECTOR E4 · 145 YARDS LONG',
    guess: 'A steel shank wound with a single thread at a constant pitch, a slotted head at one end and a sharp point at the other. The thread was cut, not cast: tool marks run unbroken from head to point. Wood fibre is packed into the grooves, as if it was backed out of a beam. We have found no beam it could have come from.',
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
    tag: 'FOUND: BAYOU BRIDGE · SECTOR D4 · 105 YARDS LONG',
    guess: 'Two turned wooden flanges on a hollow core, wound with one unbroken strand of dyed cotton. We unwound four hundred yards before we stopped, and it had not been cut once. The bore is polished smooth from turning on a pin. It stores thread, plainly. No mill we know of spins thread this thick.',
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
    tag: 'FOUND: WIRE BELT · SECTOR F3 · 145 YARDS LONG',
    guess: 'One length of drawn steel wire bent into nested loops, every bend the same radius. Pried apart, it springs back and closes again: it was made to grip. The surface is bright, with almost no rust despite months in wet snow. There is no join anywhere. We know of no press that could bend wire this thick.',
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
    tag: 'FOUND: STEEL RING · SECTOR D1 · 90 YARDS ACROSS',
    guess: 'A six-sided block of carbon steel with a threaded hole through the centre. The thread is clean and right-handed, its pitch constant end to end, and the outer corners are worn bright as if turned by a wrench many times. Compass needles swing hard near it. The bolt it fits has not been found. If it exists, it is somewhere in this country.',
    parts: [
      { k: 'cyl', x: 0, y: 0, z: 0, r: 40, h: 20 },
      { k: 'cyl', x: 0, y: 0, z: 0, r: 24, h: 20 },
      { k: 'ring', x: 0, y: 10, z: 0, r: 24, t: 2, axis: 'y' },
      { k: 'ring', x: 0, y: -10, z: 0, r: 24, t: 2, axis: 'y' },
    ],
  },
  comb: {
    name: 'OBJECT HARROW',
    tag: 'FOUND: CAUSEWAY · SECTOR E1 · 145 YARDS LONG',
    guess: 'A single moulded strip of black polymer: a straight spine and a row of fine, evenly spaced teeth, each tapered and rounded at the tip. Strands caught between the teeth are hair, each one thicker than a tent rope. No animal we know of grows hair like that. The polymer matches the other objects we have recovered.',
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
    tag: 'FOUND: STEEL IN THE PASS · SECTOR C2 · 80 YARDS ACROSS',
    guess: 'A cube of dense white polymer with rounded edges. Each face carries painted pits, one to six, and opposite faces always add up to seven. The weight is even through the block, with no hidden cavity. It is a counting system, without doubt. What it counts, and who reads it, the team will not guess.',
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
    tag: 'FOUND: RAVINE FORD · SECTOR A2 · 130 YARDS LONG',
    guess: 'Moulded orange polymer: a wide cone narrowing into a straight spout, the wall the same thickness throughout. Inside is a faint tide line of refined motor oil, the same grade we put in our own trucks. It was made to pour from a large opening into a small one. The opening it pours into has not been found.',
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
    tag: 'FOUND: HOUSE TO HOUSE · SECTOR B4 · 80 YARDS ACROSS',
    guess: 'A domed cup of pressed steel, open at the base, covered in rows of small, even dimples. The dimples are stamped, not drilled, and are worn shallow on the crown, as if something pushed against them again and again. It is armour for a single point of contact. The dome would shelter a whole platoon.',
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
    tag: 'FOUND: MAIN BRIDGE · SECTOR F2 · 145 YARDS LONG',
    guess: 'A forged steel head on a hardwood handle, a flat striking face at one end and a split, curved claw at the other. The face is pitted with hundreds of overlapping impact marks. The claw is shaped to grip and pull a nail far bigger than any we have seen. The grip is worn smooth where a hand would hold it.',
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
    tag: 'FOUND: THE NARROWS · SECTOR D3 · 145 YARDS LONG',
    guess: 'Three flat tiles of the same white composite, each split across the middle with painted pits on either half, one to six. They lie in a line, the gaps between them even to within an inch. The numbers on each tile meet the next end to end, like links in a chain. We think they were laid in order. We do not know who is keeping score.',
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
    tag: 'FOUND: THE FIELD · SECTOR B4 · 175 YARDS LONG',
    guess: 'A long black casing of ridged alloy, a sealed cap at one end and a flared head with a polished reflector and a thick glass lens at the other. The red switch on its side still moves, and a meter across the casing reads live current. Every other object we have recovered is inert. This one is not. Keep men clear of the lens.',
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
