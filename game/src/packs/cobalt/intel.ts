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
  plunger: {
    name: 'OBJECT ROYAL SCEPTRE',
    tag: 'FOUND: FROZEN CROSSING · SECTOR D1 · OLD EARTH',
    guess: 'Rod of office, carried by whoever ruled the household. The wooden shaft fits one firm hand. The red bell at the end grips any smooth floor and lets go with a loud report, which we take to be the royal salute. Every home kept one in its smallest room, beside a throne of white stone. Visitors were not told about it.',
    parts: [
      { k: 'cyl', x: 0, y: 14, z: 0, r: 3.5, h: 72 },
      { k: 'sphere', x: 0, y: 50, z: 0, r: 4 },
      { k: 'cyl', x: 0, y: -25, z: 0, r: 7, h: 8 },
      { k: 'cyl', x: 0, y: -37, z: 0, r: 23, h: 18, r2: 9 },
      { k: 'ring', x: 0, y: -46, z: 0, r: 23, t: 3, axis: 'y' },
    ],
  },
  hairdryer: {
    name: 'OBJECT HOT WIND',
    tag: 'FOUND: PASS ROAD · SECTOR C1 · OLD EARTH',
    guess: 'Sidearm of the old Earth infantry. It fires hot air at two speeds and has no other effect we can measure. Range is about one arm. Soldiers trained with it each morning in front of a mirror, aiming at their own heads, so we must assume great courage or very poor instruction. A cord kept them from charging too far.',
    parts: [
      { k: 'sphere', x: -14, y: 20, z: 0, r: 20 },
      { k: 'cyl', x: 14, y: 20, z: 0, r: 15, h: 44, axis: 'x', r2: 11 },
      { k: 'ring', x: 37, y: 20, z: 0, r: 12, t: 2, axis: 'x' },
      { k: 'ring', x: -33, y: 20, z: 0, r: 13, t: 2, axis: 'x' },
      { k: 'ring', x: -33, y: 20, z: 0, r: 7, t: 1.5, axis: 'x' },
      { k: 'box', x: -10, y: -18, z: 0, w: 14, h: 46, d: 12 },
      { k: 'box', x: -2, y: -8, z: 0, w: 4, h: 12, d: 6 },
      { k: 'cyl', x: -10, y: -46, z: 0, r: 2, h: 12 },
    ],
  },
  whisk: {
    name: 'OBJECT SMALL CAGE',
    tag: 'FOUND: PUMP ROAD · SECTOR E2 · OLD EARTH',
    guess: 'Prison for a single small bird. The bars are bent steel, closed at both ends, and there is no door, so the sentence was for life. Traces of egg inside confirm it. The long handle let a guard take the prisoner for walks. We found nine of them in one kitchen. Crime among birds must have been severe.',
    parts: [
      { k: 'cyl', x: 0, y: -30, z: 0, r: 5, h: 40 },
      { k: 'ring', x: 0, y: -8, z: 0, r: 5.5, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 20, z: 0, r: 26, t: 1, axis: 'z' },
      { k: 'ring', x: 0, y: 20, z: 0, r: 26, t: 1, axis: 'x' },
      { k: 'ring', x: 0, y: 19, z: 0, r: 25, t: 1, axis: 'z' },
      { k: 'ring', x: 0, y: -51, z: 0, r: 4, t: 1, axis: 'z' },
    ],
  },
  skate: {
    name: 'OBJECT LAND SHIP',
    tag: 'FOUND: ICE WALL · SECTOR E1 · OLD EARTH',
    guess: 'Armored transport for one foot. Four wheels, laced hull, a rubber brake at the bow. They were always issued in pairs, and each half steers for itself, which explains the many injuries in the record. Crews drove in circles for hours under colored lamps, to music. We have searched for the enemy they were fighting. There was none.',
    parts: [
      { k: 'box', x: -14, y: 18, z: 0, w: 28, h: 44, d: 24 },
      { k: 'box', x: 6, y: -8, z: 0, w: 68, h: 18, d: 26 },
      { k: 'sphere', x: 34, y: -6, z: 0, r: 12 },
      { k: 'ring', x: -14, y: 38, z: 0, r: 15, t: 3, axis: 'y' },
      { k: 'box', x: 4, y: -20, z: 0, w: 76, h: 5, d: 20 },
      { k: 'cyl', x: -20, y: -32, z: 12, r: 9, h: 7, axis: 'z' },
      { k: 'cyl', x: -20, y: -32, z: -12, r: 9, h: 7, axis: 'z' },
      { k: 'cyl', x: 26, y: -32, z: 12, r: 9, h: 7, axis: 'z' },
      { k: 'cyl', x: 26, y: -32, z: -12, r: 9, h: 7, axis: 'z' },
      { k: 'cyl', x: 44, y: -25, z: 0, r: 5, h: 9 },
    ],
  },
  lavalamp: {
    name: 'OBJECT CAPTIVE VOLCANO',
    tag: 'FOUND: THREE CAUSEWAYS · SECTOR E1 · OLD EARTH',
    guess: 'A working volcano, caught young and sealed in glass. Warmed from below, it erupts slowly and without sound for as long as anyone will watch. The owners could watch for an entire evening. We believe volcanoes ruled their nights and this was how people made peace with them. Ours has erupted four thousand times. Nobody was hurt.',
    parts: [
      { k: 'cyl', x: 0, y: -40, z: 0, r: 18, h: 20, r2: 12 },
      { k: 'cyl', x: 0, y: -26, z: 0, r: 12, h: 8, r2: 15 },
      { k: 'cyl', x: 0, y: 8, z: 0, r: 16, h: 60, r2: 8 },
      { k: 'cyl', x: 0, y: 44, z: 0, r: 8, h: 12, r2: 5 },
      { k: 'sphere', x: 2, y: -10, z: 0, r: 9 },
      { k: 'sphere', x: -2, y: 10, z: 2, r: 6 },
      { k: 'sphere', x: 1, y: 26, z: -1, r: 4 },
    ],
  },
  bowlingpin: {
    name: 'OBJECT PALE SOLDIER',
    tag: 'FOUND: SPORE WORKS · SECTOR A1 · OLD EARTH',
    guess: 'One of ten identical warriors, found standing in a wedge at the end of a polished road. They carry no weapons and show no expression. Every one has dents in the chest and none in the back, so they never once turned to run. After each defeat a machine stood them up again. We have saluted this one.',
    parts: [
      { k: 'cyl', x: 0, y: -44, z: 0, r: 9, h: 8, r2: 12 },
      { k: 'cyl', x: 0, y: -28, z: 0, r: 12, h: 24, r2: 17 },
      { k: 'cyl', x: 0, y: -4, z: 0, r: 17, h: 24, r2: 9 },
      { k: 'cyl', x: 0, y: 18, z: 0, r: 9, h: 20, r2: 7 },
      { k: 'sphere', x: 0, y: 37, z: 0, r: 11 },
      { k: 'ring', x: 0, y: 16, z: 0, r: 8.5, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 23, z: 0, r: 8, t: 1.5, axis: 'y' },
    ],
  },
  deskfan: {
    name: 'OBJECT CAGED STORM',
    tag: 'FOUND: LOST SQUADS · SECTOR A1 · OLD EARTH',
    guess: 'Weather, kept indoors. Three blades make a wind of fair strength, and the wire cage stops it from getting out. While it runs, the head turns slowly from left to right and back, looking for someone. When it finds a person, it blows on them and moves on. Survivors describe relief. We do not know what it was hoping for.',
    parts: [
      { k: 'cyl', x: 0, y: -44, z: 0, r: 24, h: 7, r2: 18 },
      { k: 'cyl', x: 0, y: -26, z: 0, r: 4, h: 32 },
      { k: 'cyl', x: 0, y: 14, z: -15, r: 10, h: 20, axis: 'z' },
      { k: 'ring', x: 0, y: 14, z: 6, r: 34, t: 2, axis: 'z' },
      { k: 'ring', x: 0, y: 14, z: -3, r: 34, t: 2, axis: 'z' },
      { k: 'ring', x: 0, y: 14, z: 9, r: 20, t: 1, axis: 'z' },
      { k: 'cyl', x: 0, y: 14, z: 3, r: 6, h: 8, axis: 'z' },
      { k: 'sphere', x: 0, y: 31, z: 3, r: 10 },
      { k: 'sphere', x: 15, y: 5, z: 3, r: 10 },
      { k: 'sphere', x: -15, y: 5, z: 3, r: 10 },
    ],
  },
  umbrella: {
    name: 'OBJECT PERSONAL ROOF',
    tag: 'FOUND: RIVER FORTRESS · SECTOR E2 · OLD EARTH',
    guess: 'The smallest house ever built. It sleeps no one, has no walls, and was carried folded until the owner felt the need to be at home. The curved handle hung it from an arm. In high wind the house attempted to leave, and many succeeded. Most were found on trains, where their owners had abandoned them without a note.',
    parts: [
      { k: 'cyl', x: 0, y: 30, z: 0, r: 48, h: 22, r2: 3 },
      { k: 'ring', x: 0, y: 19, z: 0, r: 48, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 30, z: 0, r: 26, t: 1, axis: 'y' },
      { k: 'cyl', x: 0, y: 44, z: 0, r: 1.5, h: 8 },
      { k: 'cyl', x: 0, y: -8, z: 0, r: 1.8, h: 72 },
      { k: 'ring', x: 7, y: -44, z: 0, r: 7, t: 2, axis: 'z' },
    ],
  },
  hydrant: {
    name: 'OBJECT STREET SENTINEL',
    tag: 'FOUND: COLONY PLAZA · SECTOR D3 · OLD EARTH',
    guess: 'A guard robot, and a far better one than ours. It stands at the curb in bright armor with both arms held out and has not left its post in two hundred years. No vehicle was allowed to stop near it. Old Earth dogs reported to it several times a day. We are still working to decode the messages they left.',
    parts: [
      { k: 'cyl', x: 0, y: -44, z: 0, r: 22, h: 8 },
      { k: 'cyl', x: 0, y: -12, z: 0, r: 15, h: 56 },
      { k: 'ring', x: 0, y: 16, z: 0, r: 17, t: 3, axis: 'y' },
      { k: 'sphere', x: 0, y: 22, z: 0, r: 15 },
      { k: 'box', x: 0, y: 41, z: 0, w: 8, h: 8, d: 8 },
      { k: 'cyl', x: 20, y: 0, z: 0, r: 7, h: 14, axis: 'x' },
      { k: 'cyl', x: -20, y: 0, z: 0, r: 7, h: 14, axis: 'x' },
      { k: 'cyl', x: 0, y: -4, z: 19, r: 10, h: 12, axis: 'z' },
    ],
  },
  cart: {
    name: 'OBJECT WAR CHARIOT',
    tag: 'FOUND: POWER DISTRICT · SECTOR C2 · OLD EARTH',
    guess: 'Chariot of the great food raids. The driver pushed from behind while a small child rode in the front seat as lookout. Three wheels obey the driver and the fourth does as it likes, which made every charge a surprise to both sides. Thousands were left alone in open fields. We believe the fourth wheel led them there.',
    parts: [
      { k: 'box', x: 4, y: 10, z: 0, w: 66, h: 34, d: 40 },
      { k: 'box', x: 4, y: 2, z: 0, w: 58, h: 16, d: 34 },
      { k: 'box', x: -20, y: 18, z: 0, w: 16, h: 18, d: 36 },
      { k: 'cyl', x: -40, y: 30, z: 0, r: 3, h: 46, axis: 'z' },
      { k: 'box', x: 2, y: -28, z: 0, w: 64, h: 3, d: 34 },
      { k: 'cyl', x: -28, y: -38, z: 15, r: 6, h: 4, axis: 'z' },
      { k: 'cyl', x: -28, y: -38, z: -15, r: 6, h: 4, axis: 'z' },
      { k: 'cyl', x: 32, y: -38, z: 15, r: 6, h: 4, axis: 'z' },
      { k: 'cyl', x: 32, y: -38, z: -15, r: 6, h: 4, axis: 'x' },
    ],
  },
  gamepad: {
    name: 'OBJECT PEACE TREATY',
    tag: 'FOUND: EVACUATION ROUTE · SECTOR C3 · OLD EARTH',
    guess: 'Instrument for settling wars without leaving the couch. Both leaders held one and pressed the buttons with great force until a winner was declared. A cross on the left, four colored seals on the right. The grip is worn smooth, so the talks ran late into the night. We estimate it ended more wars than all our weapons together.',
    parts: [
      { k: 'box', x: 0, y: 6, z: 0, w: 60, h: 34, d: 14 },
      { k: 'cyl', x: -36, y: -8, z: 0, r: 11, h: 44, r2: 14 },
      { k: 'cyl', x: 36, y: -8, z: 0, r: 11, h: 44, r2: 14 },
      { k: 'box', x: -22, y: 10, z: 9, w: 16, h: 5, d: 4 },
      { k: 'box', x: -22, y: 10, z: 9, w: 5, h: 16, d: 4 },
      { k: 'cyl', x: 22, y: 17, z: 9, r: 3.5, h: 4, axis: 'z' },
      { k: 'cyl', x: 22, y: 3, z: 9, r: 3.5, h: 4, axis: 'z' },
      { k: 'cyl', x: 15, y: 10, z: 9, r: 3.5, h: 4, axis: 'z' },
      { k: 'cyl', x: 29, y: 10, z: 9, r: 3.5, h: 4, axis: 'z' },
      { k: 'cyl', x: -9, y: -6, z: 10, r: 6, h: 7, axis: 'z' },
      { k: 'cyl', x: 9, y: -6, z: 10, r: 6, h: 7, axis: 'z' },
    ],
  },
  discoball: {
    name: 'OBJECT SMALL SUN',
    tag: 'FOUND: THE CORE · SECTOR B1 · OLD EARTH',
    guess: 'The spare sun. Old Earth hung one in every public hall in case the first should fail. It is covered in several hundred mirrors, turns on a motor, and fills a dark room with moving stars. People gathered below it on Saturday nights and practiced for the end of the world. By all accounts they looked forward to it.',
    parts: [
      { k: 'sphere', x: 0, y: -8, z: 0, r: 38 },
      { k: 'ring', x: 0, y: -8, z: 0, r: 38.5, t: 1, axis: 'y' },
      { k: 'ring', x: 0, y: 10, z: 0, r: 33.5, t: 1, axis: 'y' },
      { k: 'ring', x: 0, y: -26, z: 0, r: 33.5, t: 1, axis: 'y' },
      { k: 'cyl', x: 0, y: 32, z: 0, r: 7, h: 6 },
      { k: 'ring', x: 0, y: 39, z: 0, r: 4, t: 1, axis: 'z' },
      { k: 'cyl', x: 0, y: 47, z: 0, r: 1, h: 10 },
    ],
  },
}
