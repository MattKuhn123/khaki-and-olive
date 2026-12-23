// COBALT & CRIMSON: the Intel file. Each piece of intel is a blueprint of one piece of old Earth junk (built from
// simple solid parts, drawn as a wireframe you can spin), the name the colony gave it, and the survey team's notes.
// The joke is that they are sure what it is and they are wrong: played completely straight, never naming the real thing.
// They are a survey team of toy soldiers: small, careful and modest. They take it for plain space equipment, measure it in
// troopers (one is about 5 cm), report what the test did, and never say, or notice, that they are toys.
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
    name: 'OBJECT DOUBLE HATCH',
    tag: 'FOUND: CRASH SITE · SECTOR B1 · OLD EARTH',
    guess: 'Airlock with two narrow chambers, four troopers high. A lever on the side lowers the load, and the walls then heat for about two minutes. We think this kept Earth germs off the ship. Burnt crumbs in the floor suggest it was set too high. The dial runs from 1 to 6. We tested 2 and moved the team back.',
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
    name: 'OBJECT FLOAT PROBE',
    tag: 'FOUND: FUEL DEPOT · SECTOR B4 · OLD EARTH',
    guess: 'Unmanned water probe, a little taller than a trooper. The shell is hollow, yellow and much like our own helmets in material. In a flooded crater it stayed upright in all twelve trials. Squeezing the hull produces one short tone, probably a low battery warning. We have not found the battery.',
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
    name: 'OBJECT NOSE SECTION',
    tag: 'FOUND: MAIN FOUNDRY · SECTOR A2 · OLD EARTH',
    guess: 'Front end of a small rocket, about ten troopers tall. The shape is right and the pale bands reflect light, which would help a recovery crew find it. There is a hole at the tip and no sign of an engine. The square base is not aerodynamic. We assume this was an early model.',
    parts: [
      { k: 'box', x: 0, y: -38, z: 0, w: 62, h: 6, d: 62 },
      { k: 'cyl', x: 0, y: 2, z: 0, r: 23, h: 74, r2: 5 },
      { k: 'ring', x: 0, y: -8, z: 0, r: 18, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 10, z: 0, r: 13, t: 1.5, axis: 'y' },
      { k: 'ring', x: 0, y: 39, z: 0, r: 5, t: 1.5, axis: 'y' },
    ],
  },
  gnome: {
    name: 'OBJECT SENTRY, SMALL',
    tag: 'FOUND: LAST BEACON · SECTOR C2 · OLD EARTH',
    guess: 'Fixed sentry in painted clay, six troopers tall. The red cone on the head is likely a sensor cover. We watched it for nine days and it did not move. Moss on the north side suggests this is normal. It has no weapon and no radio. We still ask new recruits to walk around it.',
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
    name: 'OBJECT DOCKING CLAMP',
    tag: 'FOUND: FROZEN CROSSING · SECTOR D1 · OLD EARTH',
    guess: 'Suction clamp for joining two ships, ten troopers long. The rubber cup held a smooth deck plate against the pull of four troopers, then let go without warning. The wooden shaft is an odd choice for space work. Traces of water in the cup suggest a leak. One trooper is still stuck to the test plate. He is comfortable.',
    parts: [
      { k: 'cyl', x: 0, y: 14, z: 0, r: 3.5, h: 72 },
      { k: 'sphere', x: 0, y: 50, z: 0, r: 4 },
      { k: 'cyl', x: 0, y: -25, z: 0, r: 7, h: 8 },
      { k: 'cyl', x: 0, y: -37, z: 0, r: 23, h: 18, r2: 9 },
      { k: 'ring', x: 0, y: -46, z: 0, r: 23, t: 3, axis: 'y' },
    ],
  },
  hairdryer: {
    name: 'OBJECT HAND THRUSTER',
    tag: 'FOUND: PASS ROAD · SECTOR C1 · OLD EARTH',
    guess: 'Small thruster with a grip, for moving about outside a ship. It pushes warm air at two speeds. At the low setting a trooper slid eleven paces. At the high setting his boots began to soften, and we stopped. The cord is short, so trips were probably brief. Fuel type is unknown.',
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
    name: 'OBJECT LOOP ANTENNA',
    tag: 'FOUND: PUMP ROAD · SECTOR E2 · OLD EARTH',
    guess: 'Receiving antenna, six troopers long. Eight steel loops meet at a sealed handle. We pointed it at the sky for three nights and logged a faint hum, which turned out to be Corporal Finch. Dried egg on the loops was sent to the lab. The lab says it is egg. Work continues.',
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
    name: 'OBJECT ROVER, OPEN TOP',
    tag: 'FOUND: ICE WALL · SECTOR E1 · OLD EARTH',
    guess: 'Surface rover with four wheels and no engine, seats six. The cabin laces shut from the front, which takes a full squad. The rubber block at the nose appears to be the brake. On a gentle slope it reached a good speed and we learned that the brake is at the wrong end. A second one was found nearby, facing the other way.',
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
    name: 'OBJECT SAMPLE TANK',
    tag: 'FOUND: THREE CAUSEWAYS · SECTOR E1 · OLD EARTH',
    guess: 'Sealed specimen tank, eight troopers tall. The sample is orange and soft. When the base is warm it rises, splits, sinks and joins up again. We counted this four thousand times and found no pattern. It does not respond to tapping. Two of the observers have asked to stay on the night shift.',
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
    name: 'OBJECT FUEL CELL, EMPTY',
    tag: 'FOUND: SPORE WORKS · SECTOR A1 · OLD EARTH',
    guess: 'Pressure bottle, eight troopers tall, solid all the way through. This leaves no room for fuel. Two red bands at the neck may be the fill line. It is easy to knock over and hard to stand back up, which took us most of a morning. Ten were stored together in a triangle. We do not know why they were kept so close.',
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
    name: 'OBJECT PROPULSION UNIT',
    tag: 'FOUND: LOST SQUADS · SECTOR A1 · OLD EARTH',
    guess: 'Engine with three blades, eight troopers tall, in a wire guard. It moves a good amount of air but the stand does not go anywhere. The head turns slowly from left to right, so steering seems to work. Anyone lighter than a full kit should stay behind the yellow line. We have added a yellow line.',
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
    name: 'OBJECT FOLDING DISH',
    tag: 'FOUND: RIVER FORTRESS · SECTOR E2 · OLD EARTH',
    guess: 'Portable signal dish, twenty troopers across when open. The fabric skin sheds water but picks up no signal we can detect. It opens with one button and closes with some effort. In a light wind it lifted three troopers off the pad. They reported a good view. We now test it indoors.',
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
    name: 'OBJECT FUEL PORT',
    tag: 'FOUND: COLONY PLAZA · SECTOR D3 · OLD EARTH',
    guess: 'Refuelling point for ground vehicles, fifteen troopers tall and bolted down. Three capped valves fit no hose we own. The iron is thick and the red paint has been redone many times, so it was well looked after. We opened one valve a quarter turn. The fuel is water. The camp has since been moved uphill.',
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
    name: 'OBJECT CARGO LANDER',
    tag: 'FOUND: POWER DISTRICT · SECTOR C2 · OLD EARTH',
    guess: 'Open frame lander, twenty troopers tall. The wire hull keeps the weight down but does not hold air. Three wheels roll straight. The fourth turns on its own, and we have replaced it twice with the same result. A folding seat near the handle is about right for a pilot. A paper found in the hold lists milk, bread and batteries.',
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
    name: 'OBJECT FLIGHT CONTROLS',
    tag: 'FOUND: EVACUATION ROUTE · SECTOR C3 · OLD EARTH',
    guess: 'Control panel from a small ship, three troopers wide. The cross on the left steers. The four buttons on the right are marked by color only, so pilots must have trained for some time. Wear is heaviest on one button. We pressed it and nothing happened nearby. We have asked the other camps to check.',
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
    name: 'OBJECT STAR PROJECTOR',
    tag: 'FOUND: THE CORE · SECTOR B1 · OLD EARTH',
    guess: 'Navigation aid, six troopers across, covered in small square mirrors. With one lamp on it, the walls fill with moving points of light. We compared them with the star charts and found no match. A slow motor in the mount turns it once a minute. The survey team stood under it for an hour, for accuracy.',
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
