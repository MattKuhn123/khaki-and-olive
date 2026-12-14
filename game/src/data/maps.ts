// Every mission's ground plan and olive plan as plain data: where things are, what olive has
// and when it comes. src/missions/custom.ts plays every map in MAPS.custom (boot camp has its own
// rules, src/missions/bootcamp.ts), and the map and mission lab (/maps/) edits them: its Send to game
// button writes changed sections back in here (scripts/lab-patch.ts).
// Map units: x to the east, y to the south; Sandbox and Frostbite are 1500 x 950.
import type { PowerId, UnitKind } from './stats'
import type { Pt } from '../sim/geom'
import type { ObstacleSpec, PointSpec } from '../missions/types'
import type { Tier } from '../sim/difficulty'

/** One soldier in a starting olive squad (dropped on the nearest open ground). */
export interface ManSpec { k: UnitKind; x: number; y: number }
/** An olive squad on the map at the start. route: a patrol, walking from stop to stop and round
 *  again until it meets khaki (without one, the squad digs in where it stands). */
/** A squad on the map: olive, or (ally) a khaki squad you don't command, scripted like olive.
 *  route: an olive patrol walks its stops round and round; an ally pushes through them once, fighting
 *  as it goes, and holds the last. cut (allies): cut off, it holds until your men reach it.
 *  at (allies): turns up this many seconds in, where it's placed (left out: there from the start). */
export interface GarrisonSpec { name: string; key: string; men: ManSpec[]; route?: Pt[]; ally?: boolean; cut?: boolean; at?: number }
export interface Medals { speed: [number, number]; carnage: [number, number, number]; thrift: [number, number, number] }

/** What every mission's map has. */
export interface MapBase {
  /** x of each line between sector columns, y of each line between rows */
  sectors: { xs: number[]; ys: number[] }
  obstacles: ObstacleSpec[]
  points: PointSpec[]
  /** rally: where fresh squads gather; rifles1/2: where the first rifle squads start */
  anchors: Record<string, Pt>
  /** dashed tape around the khaki start area */
  tape: { x: number; y: number; w: number; h: number }
  garrisons: GarrisonSpec[]
  /** speed: gold and silver times in seconds; carnage: olive melted for gold/silver/bronze; thrift: specials lost */
  medals: Medals
  /** powers the quartermaster offers, and the ones picked by Standard issue (and the bots) */
  powers: PowerId[]
  standardPowers: PowerId[]
  /** which specials the command post offers (keys of STATS.specials); leave out for every one.
   *  Engineers only ever come on a map with engineer jobs. */
  specials?: string[]
  /** the squads (up to 6): each a rifle squad or a special, on the field at the start or arriving later. Leave out for two rifle squads that start plus `specials` arriving later. */
  roster?: { id: string; start?: boolean }[]
  /** what arrivals are paid from; leave out for STATS.reserves.start */
  reserves?: number
  /** how hard it's meant to be (see src/sim/difficulty.ts); the bots measure what it really is */
  tier?: Tier
}

/** Every mission's map but boot camp is made in the map lab. Ground: what the map is painted with. */
export type Biome = 'desert' | 'alpine' | 'swamp' | 'urban'
/** A painted line through its points: a road (a street in town; convoys drive them), a deep river,
 *  a ravine (a rocky cut: blocks everyone like a river, crossed at fords and bridges the same way)
 *  a wadi (a dry wash: looks only) or a cliff (a rock face: nobody crosses it anywhere, but men see and
 *  shoot across; the high side is on the left going from the first dot to the last) or barbed wire (men
 *  can't get through it; tanks and trucks roll over it and flatten a gap; engineers cut gaps) or tank traps
 *  (steel hedgehogs: tanks and trucks can't get through, men walk through; engineers blow gaps). w: width in px. */
/** How far a cliff's rock face hangs down the screen below its lip, in widths (it blocks all of it). */
export const CLIFF_DROP = 1.5
export interface PaintLine { k: 'road' | 'river' | 'ravine' | 'wadi' | 'cliff' | 'wire' | 'traps'; w: number; pts: Pt[] }
/** A painted outline: marsh (bogs everyone down, tanks nearly stop), water (deep: blocks like a
 *  river) or paved (town ground, looks only). */
export interface PaintArea { k: 'marsh' | 'water' | 'paved'; pts: Pt[] }
/** A way over a river, a ravine or water: a ford (wade across, slow like marsh; over a ravine it's a
 *  rough track down and up, no slower) or a bridge. r: its half width.
 *  A bridge can be marked for engineers: blow (they can blow it up) or broken (it starts down, and they rebuild it).
 *  sappers: olive sapper teams come for the bridge at these times (seconds in), walking in at wave entry
 *  `from`. Olive standing on it with no khaki near sets a charge; heavy shelling can bring it down too. */
export interface Crossing { k: 'ford' | 'bridge'; x: number; y: number; r: number; blow?: boolean; broken?: boolean; sappers?: { at: number[]; from: number } }
/** Something khaki has to blow up (the destroy goal). */
export interface TargetSpec { name: string; x: number; y: number }
/** How the map is won.
 *  hold: take every objective, then hold them all until the last wave is beaten.
 *  escort: get `need` of `trucks` trucks down road number `road` (a road line, counted from 0) to its end.
 *    detour: another road the trucks take instead if a bridge on their road goes down (it starts on the
 *    same dots, then goes round). tankAt / tankFrom: an olive tank comes in at wave entry `tankFrom` once
 *    the lead truck is `tankAt` of the way (0 to 1).
 *  destroy: blow up every target (blasts, or men standing at one with no olive near).
 *  survive: keep the khaki base for `survive` seconds. */
export interface Goal { type: 'hold' | 'escort' | 'destroy' | 'survive'; survive: number; road: number; trucks: number; need: number; targets: TargetSpec[]; detour?: number; tankAt?: number; tankFrom?: number }
/** An olive wave: it walks in at entry number `from`, tanks with it.
 *  truck: the men ride in on trucks, five to a truck (only from an entry on the north edge).
 *  mortars: olive mortars land on what the wave is going for as it comes in.
 *  banner: the big headline when it comes (left out: the game picks one). */
export interface CustomWave { at: number; rifles: number; mg: number; bazooka: number; tanks: number; from: number; truck?: boolean; mortars?: boolean; banner?: [string, string] }

/** Olive steps: what olive does on a map, and when (the map lab's Olive tab). A step waits for its
 *  moment (when), then gives its order (do) once, to the olive it names (who).
 *  Every map's old wave list turned into steps "at a time · a fresh force from an entry · go for the goal". */
export type OliveWhen =
  | { k: 'time'; t: number }
  /** a set time after another step (by index) has gone */
  | { k: 'after'; step: number; wait: number }
  /** khaki takes this objective */
  | { k: 'captured'; id: string }
  /** khaki men walk into this sector */
  | { k: 'entered'; i: number; j: number }
  /** this many of the map's targets are blown up */
  | { k: 'targets'; n: number }
  /** every man another step's order went to is dead (that step must have gone) */
  | { k: 'wiped'; step: number }
/** A fresh force walking (or riding) in at an entry, as the old waves did. */
export interface OliveForce { k: 'new'; from: number; rifles: number; mg: number; bazooka: number; tanks: number; truck?: boolean }
export type OliveWho =
  | OliveForce
  /** olive squads placed on the map, by name (every one with that name) */
  | { k: 'squad'; name: string }
  /** every olive squad placed on the map (patrols too) */
  | { k: 'garrisons' }
  /** whoever another step's order went to (the fresh force it brought, say) */
  | { k: 'step'; step: number }
export type OliveDo =
  /** what olive waves always went for: the convoy, the nearest target still standing, or what khaki holds */
  | { k: 'goal' }
  /** Attack hunts the sector down, then holds it; Defend holds it and never leaves (khaki's own sector orders) */
  | { k: 'attack' | 'defend'; i: number; j: number }
  /** olive mortars on a sector (no sector: on the goal) */
  | { k: 'mortar'; i?: number; j?: number }
export interface OliveStep {
  when: OliveWhen
  /** left out for a mortar step */
  who?: OliveWho
  do: OliveDo
  /** a fresh force: olive mortars land on what it's going for as it comes in */
  mortars?: boolean
  /** the big headline when it goes (left out: a fresh force gets one picked by the game, others none) */
  banner?: [string, string]
}
export interface CustomMap extends MapBase {
  /** a short name ('c-' and a name for maps made in the lab); it is how the lab, "Play this", the
   *  campaign and saved progress find the map */
  id: string
  name: string
  sub: string
  biome: Biome
  size: { w: number; h: number }
  lines: PaintLine[]
  areas: PaintArea[]
  crossings: Crossing[]
  goal: Goal
  /** what olive does and when (see OliveStep). Maps from before steps have `waves` instead: oliveSteps() reads either. */
  olive?: OliveStep[]
  /** the old wave list (only maps saved before olive steps): read through oliveSteps() */
  waves?: CustomWave[]
  /** map-edge spots where fresh olive forces walk in */
  entries: Pt[]
  /** olive mortars range on the convoy (or what khaki holds) from this many seconds in, every 80 to 110 s */
  barrage?: number
  /** a wave that walks in splits into squads of this many men (left out: 6) */
  waveSquad?: number
  briefing: { pitch: string; intro: string; tip: string }
  /** the random seeds for the rocks' shapes and the painted ground (left out: from the map's place in the list) */
  seeds?: { map: number; ground: number }
}

/** What a boot camp drill teaches (src/missions/bootcamp.ts says when each one is done). */
export type BootKind = 'controls' | 'attack' | 'rifles' | 'post' | 'tank' | 'engineer' | 'nest' | 'flare' | 'air' | 'defend' | 'fallback'
/** One boot camp drill. Text can use {sector} (where the drill's olive, or the gate, is),
 *  {squad} (the squad it's about), {secs} (seconds left), and {Tap} / {Hold} / {Drag} / {Pan} / {Zoom}
 *  (the right words for a phone or a mouse). */
export interface BootDrill {
  k: BootKind
  /** the drill's olive squad, placed when the drill starts (attack, tank, nest, flare and air drills) */
  name: string
  men: ManSpec[]
  /** command points topped up to this when the drill starts (0: left alone) */
  cp: number
  /** Command's order on the radio when the drill starts */
  say: string
  /** Command's line once it's done ('' for none) */
  after: string
  /** the hint on the radio strip at each moment of the drill (the lab names each moment) */
  tips: Record<string, string>
}
/** Boot camp, the tutorial: its own copy of the Sandbox ground, and its drills in order. */
export interface BootMap extends MapBase {
  sub: string
  /** Command's first line, and the seconds until the first drill */
  hello: string
  first: number
  /** seconds between one drill ending and the next starting */
  gap: number
  drills: BootDrill[]
  /** the last radio line, the banner with it, and the end screen's title and text */
  bye: string
  banner: [string, string]
  end: [string, string]
  /** plain text: the one-liner on the mission list, the short and full briefing, the tip, the rules */
  briefing: { pitch: string; short: string; intro: string; tip: string; rules: string[] }
}

/** A map's olive steps: its own list, or (a map saved before steps) its old waves read as steps. */
export function oliveSteps(m: { olive?: OliveStep[]; waves?: CustomWave[] }): OliveStep[] {
  return m.olive ?? (m.waves ?? []).map(wavesStep)
}
/** One old wave as a step: at its time, a fresh force from its entry goes for the goal. */
export function wavesStep(w: CustomWave): OliveStep {
  const st: OliveStep = { when: { k: 'time', t: w.at }, who: { k: 'new', from: w.from, rifles: w.rifles, mg: w.mg, bazooka: w.bazooka, tanks: w.tanks, ...(w.truck ? { truck: true } : {}) }, do: { k: 'goal' } }
  if (w.mortars) st.mortars = true
  if (w.banner) st.banner = w.banner
  return st
}

export const MAPS: { bootcamp: BootMap; custom: CustomMap[] } = {
  // Boot camp: a copy of the Sandbox ground (the gate on the east track is the engineers' drill),
  // then the drills in the order they run.
  bootcamp: {
    sub: 'Learn the ropes',
    sectors: { xs: [495, 985, 1280], ys: [360, 610, 800] },
    obstacles: [
      { k: 'rock', x: 250, y: 300, r: 30 },
      { k: 'rock', x: 300, y: 200, r: 22 },
      { k: 'rock', x: 475, y: 300, r: 26 },
      { k: 'rock', x: 455, y: 198, r: 20 },
      { k: 'rock', x: 205, y: 235, r: 18 },
      { k: 'rock', x: 525, y: 250, r: 16 },
      { k: 'post', post: 'mast', x: 362, y: 240, r: 9 },
      { k: 'bags', x: 306, y: 300, w: 52, h: 10 },
      { k: 'bags', x: 376, y: 300, w: 52, h: 10 },
      { k: 'bags', x: 296, y: 252, w: 10, h: 58 },
      { k: 'bags', x: 428, y: 252, w: 10, h: 58 },
      { k: 'bld', x: 1015, y: 385, w: 70, h: 55 },
      { k: 'bld', x: 1165, y: 375, w: 80, h: 50 },
      { k: 'bld', x: 1005, y: 520, w: 62, h: 70 },
      { k: 'bld', x: 1180, y: 525, w: 75, h: 62 },
      { k: 'post', post: 'well', x: 1122, y: 470, r: 11 },
      { k: 'bags', x: 1088, y: 568, w: 64, h: 10 },
      { k: 'bags', x: 1242, y: 445, w: 10, h: 50 },
      { k: 'scrub', x: 170, y: 660, r: 26 },
      { k: 'scrub', x: 268, y: 630, r: 24 },
      { k: 'scrub', x: 340, y: 594, r: 28 },
      { k: 'scrub', x: 415, y: 560, r: 24 },
      { k: 'scrub', x: 482, y: 552, r: 27 },
      { k: 'scrub', x: 552, y: 518, r: 25 },
      { k: 'scrub', x: 612, y: 478, r: 28 },
      { k: 'scrub', x: 672, y: 440, r: 24 },
      { k: 'scrub', x: 732, y: 400, r: 27 },
      { k: 'scrub', x: 792, y: 362, r: 24 },
      { k: 'scrub', x: 852, y: 322, r: 26 },
      { k: 'scrub', x: 906, y: 282, r: 24 },
      { k: 'scrub', x: 962, y: 242, r: 26 },
      { k: 'scrub', x: 1015, y: 205, r: 22 },
      { k: 'scrub', x: 975, y: 470, r: 22 },
      { k: 'scrub', x: 1272, y: 520, r: 20 },
      { k: 'scrub', x: 1215, y: 645, r: 24 },
      { k: 'scrub', x: 1040, y: 642, r: 22 },
      { k: 'scrub', x: 180, y: 400, r: 24 },
      { k: 'scrub', x: 215, y: 458, r: 22 },
      { k: 'scrub', x: 150, y: 350, r: 20 },
      { k: 'scrub', x: 1335, y: 560, r: 24 },
      { k: 'scrub', x: 1385, y: 420, r: 22 },
      { k: 'scrub', x: 1302, y: 380, r: 20 },
      { k: 'scrub', x: 560, y: 820, r: 20 },
      { k: 'scrub', x: 880, y: 790, r: 22 },
      { k: 'rock', x: 600, y: 710, r: 22 },
      { k: 'rock', x: 720, y: 640, r: 18 },
      { k: 'rock', x: 905, y: 660, r: 26 },
      { k: 'rock', x: 1010, y: 770, r: 20 },
      { k: 'rock', x: 455, y: 505, r: 20 },
      { k: 'rock', x: 830, y: 520, r: 16 },
      { k: 'rock', x: 1310, y: 290, r: 26 },
      { k: 'rock', x: 1360, y: 700, r: 24 },
      { k: 'rock', x: 150, y: 560, r: 18 },
      { k: 'rock', x: 610, y: 300, r: 24 },
      { k: 'rock', x: 680, y: 190, r: 20 },
      { k: 'rock', x: 1150, y: 250, r: 18 },
      { k: 'rock', x: 1270, y: 810, r: 22 },
      { k: 'rock', x: 380, y: 720, r: 18 },
      { k: 'rock', x: 760, y: 770, r: 16 },
      { k: 'rock', x: 1000, y: 345, r: 14 },
      { k: 'rock', x: 1225, y: 700, r: 16 },
      { k: 'rock', x: 540, y: 400, r: 16 },
      { k: 'rock', x: 260, y: 780, r: 20 },
      { k: 'rock', x: 1440, y: 560, r: 18 },
      { k: 'rock', x: 100, y: 150, r: 20 },
      { k: 'gate', x: 872, y: 680, w: 16, h: 52 },
    ],
    points: [{ id: 'rally', name: 'Trucks', x: 580, y: 885, r: 70, owner: 'khaki', base: true }],
    anchors: { rally: { x: 580, y: 880 }, rifles1: { x: 470, y: 890 }, rifles2: { x: 690, y: 890 } },
    tape: { x: 240, y: 840, w: 680, h: 100 },
    garrisons: [],
    medals: { speed: [300, 600], carnage: [999, 999, 999], thrift: [0, 0, 0] },
    powers: ['arty', 'napalm', 'air'],
    standardPowers: ['arty', 'napalm', 'air'],
    hello: 'Listen up, troops. This is boot camp. Do what I say, when I say it.',
    first: 1.5,
    gap: 2.5,
    drills: [
      {
        k: 'controls',
        name: '',
        men: [],
        cp: 0,
        say: 'First the basics: look around the map, get in close, then pick a squad and let it go.',
        after: 'Good. Now let\'s put that to work.',
        tips: {
          pan: '{Pan} to look around the map.',
          zoom: '{Zoom} to get in closer.',
          pick: '{Tap} Rifles 1 to pick it.',
          unpick: '{Tap} open ground to unpick it.',
        },
      },
      {
        k: 'attack',
        name: 'Olive scouts',
        men: [
          { k: 'rifle', x: 730, y: 660 },
          { k: 'rifle', x: 760, y: 672 },
          { k: 'rifle', x: 790, y: 660 },
        ],
        cp: 0,
        say: 'Olive scouts in {sector}. Pick Rifles 1, then drag out a circle on them!',
        after: 'Clear. A squad hunts inside its circle, then holds there.',
        tips: {
          pick: '{Tap} Rifles 1 to pick it.',
          order: '{Drag} out a circle on {sector}.',
          going: 'Rifles 1 is on its way. Clear {sector}.',
        },
      },
      {
        k: 'rifles',
        name: '',
        men: [],
        cp: 0,
        say: 'Fresh squads come in on their own while your reserves last. One is on its way now!',
        after: '',
        tips: { call: 'Fresh riflemen on their way. Hang tight.' },
      },
      {
        k: 'post',
        name: '',
        men: [],
        cp: 0,
        say: 'We hold the Radio Mast now, so it is a command post too. You pick where fresh squads come in.',
        after: 'Good. They come in at that post until you pick another.',
        tips: {
          tap: '{Tap} the RADIO MAST name tag to send fresh squads there.',
          going: 'Fresh riflemen on their way to the Radio Mast.',
        },
      },
      {
        k: 'tank',
        name: 'Olive tank',
        men: [{ k: 'tank', x: 1110, y: 690 }],
        cp: 0,
        say: 'Olive tank in {sector}! Bullets bounce off it. Bazookas are on their way. Send them at it!',
        after: 'Tank brewed up! Machine guns beat bazookas, bazookas beat tanks, tanks beat machine guns.',
        tips: {
          call: 'More bazookas on their way. Hang tight.',
          pick: '{Tap} the bazooka card to pick it.',
          order: '{Drag} out a circle on the tank.',
          going: 'Bazookas going in. Kill that tank!',
        },
      },
      {
        k: 'engineer',
        name: '',
        men: [],
        cp: 0,
        say: 'Roadblock on the track in {sector}. That\'s a job for engineers. They are on their way. Send them at the gate!',
        after: 'Gate open! Engineers also blow bridges, rig buildings, fix bridges and clear minefields.',
        tips: {
          call: 'More engineers on their way. Hang tight.',
          pick: '{Tap} the engineer card to pick it.',
          order: '{Hold} the gate to send them to work.',
          working: 'Engineers at work. Cover them!',
        },
      },
      {
        k: 'nest',
        name: 'Olive nest',
        men: [
          { k: 'rifle', x: 300, y: 670 },
          { k: 'mg', x: 325, y: 660 },
          { k: 'rifle', x: 350, y: 672 },
        ],
        cp: 4,
        say: 'MG nest in {sector}, behind sandbags. Bullets bounce off cover, fire does not. Napalm it!',
        after: 'Burned out! Remember: fire and bombs reach men behind cover.',
        tips: {
          arm: '{Tap} Napalm, then aim at the nest.',
          aim: 'Press by the nest, drag the way the plane flies.',
        },
      },
      {
        k: 'flare',
        name: 'Olive patrol',
        men: [
          { k: 'rifle', x: 720, y: 470 },
          { k: 'rifle', x: 745, y: 480 },
          { k: 'rifle', x: 770, y: 470 },
          { k: 'rifle', x: 745, y: 455 },
        ],
        cp: 3,
        say: 'Flare up! Olive patrol in {sector}, we need artillery!',
        after: 'On target! Squads in trouble pop flares. Two taps answers them.',
        tips: {
          arm: '{Tap} the flashing button twice.',
          aim: '{Tap} Artillery again to hit the flare.',
        },
      },
      {
        k: 'air',
        name: 'Olive column',
        men: [
          { k: 'rifle', x: 1040, y: 470 },
          { k: 'rifle', x: 1068, y: 470 },
          { k: 'rifle', x: 1096, y: 470 },
          { k: 'rifle', x: 1124, y: 470 },
          { k: 'rifle', x: 1152, y: 470 },
          { k: 'rifle', x: 1180, y: 470 },
        ],
        cp: 5,
        say: 'Olive column lined up in {sector}. Bomber\'s yours: drag along their line so every bomb counts!',
        after: 'Good run! Big booms cost command points. Kills, captures and waves earn them.',
        tips: {
          arm: '{Tap} Airstrike, then drag along the column.',
          aim: 'Press one end of the column, drag along it.',
          gone: 'Bombs away!',
        },
      },
      {
        k: 'defend',
        name: '',
        men: [],
        cp: 0,
        say: 'Now hold a spot. Pick a squad, press the ground and drag: the drag sets how far they roam and which way they face.',
        after: 'Good. That squad will hold that spot and never stray from your circle.',
        tips: {
          pick: '{Tap} a squad to pick it.',
          order: '{Drag} out a circle on the ground.',
          going: '{squad} is on its way.',
        },
      },
      {
        k: 'fallback',
        name: '',
        men: [],
        cp: 0,
        say: 'Last drill. Fall back sends a squad running home, and specials that make it back give their cost back to the reserves. Fall back {squad}!',
        after: '',
        tips: {
          alone: 'Last drill. When a squad is in over its head, Fall back sends it running home. Try it!',
          pick: '{Tap} a squad to pick it.',
          order: '{Tap} ↩ Fall back to send it home.',
          going: '{squad} heading home. Back in reserve when they arrive.',
        },
      },
    ],
    bye: 'That\'s boot camp, troops. You\'re ready for the real thing. Dismissed!',
    banner: ['Boot camp complete', 'The campaigns are waiting.'],
    end: ['Boot camp complete', 'You know the drill. The campaigns are waiting.'],
    briefing: {
      pitch: 'A live-fire drill. Command walks you through the controls and every order, squad and power, one at a time.',
      short: 'A short live-fire drill. Command talks you through it on the radio, one step at a time. The lit-up button or map spot is your next move.',
      intro: 'A short live-fire drill. Command talks you through orders, reinforcements, support powers and flares. Each step waits until you have done it.',
      tip: 'You cannot lose boot camp. Take your time.',
      rules: [
        'Follow the radio. The glowing button or map ring shows where to press next.',
        'You cannot lose here.',
      ],
    },
  },
  // Every mission's map, Mission 1 on, in this order: Sandbox and Frostbite first, then the maps made
  // in the map lab (/maps/), which edits them all the same way.
  custom: [
    {
      id: 'sandbox',
      name: 'Operation Sandbox',
      sub: 'Dry wadi crossing',
      biome: 'desert',
      size: { w: 1500, h: 950 },
      sectors: { xs: [495, 985, 1280], ys: [360, 610, 800] },
      lines: [
        { k: 'wadi', w: 70, pts: [{ x: 120, y: 690 }, { x: 210, y: 659 }, { x: 298, y: 624 }, { x: 387, y: 586 }, { x: 477, y: 544 }, { x: 568, y: 498 }, { x: 660, y: 445 }, { x: 755, y: 387 }, { x: 853, y: 322 }, { x: 954, y: 250 }, { x: 1060, y: 170 }] },
        { k: 'road', w: 16, pts: [{ x: 580, y: 960 }, { x: 631, y: 871 }, { x: 716, y: 800 }, { x: 820, y: 743 }, { x: 931, y: 693 }, { x: 1036, y: 648 }, { x: 1120, y: 600 }] },
        { k: 'road', w: 16, pts: [{ x: 1122, y: 380 }, { x: 1123, y: 315 }, { x: 1128, y: 250 }, { x: 1135, y: 185 }, { x: 1142, y: 120 }, { x: 1148, y: 55 }, { x: 1150, y: -10 }] },
        { k: 'road', w: 16, pts: [{ x: 1290, y: -10 }, { x: 1287, y: 59 }, { x: 1277, y: 133 }, { x: 1263, y: 211 }, { x: 1243, y: 290 }, { x: 1218, y: 367 }, { x: 1190, y: 440 }] },
        { k: 'road', w: 9, pts: [{ x: 366, y: 312 }, { x: 380, y: 383 }, { x: 408, y: 459 }, { x: 450, y: 538 }, { x: 504, y: 618 }, { x: 571, y: 699 }, { x: 650, y: 780 }] },
      ],
      areas: [],
      crossings: [],
      obstacles: [
        { k: 'rock', x: 250, y: 300, r: 30 },
        { k: 'rock', x: 300, y: 200, r: 22 },
        { k: 'rock', x: 475, y: 300, r: 26 },
        { k: 'rock', x: 455, y: 198, r: 20 },
        { k: 'rock', x: 205, y: 235, r: 18 },
        { k: 'rock', x: 525, y: 250, r: 16 },
        { k: 'post', post: 'mast', x: 362, y: 240, r: 9 },
        { k: 'bags', x: 306, y: 300, w: 52, h: 10 },
        { k: 'bags', x: 376, y: 300, w: 52, h: 10 },
        { k: 'bags', x: 296, y: 252, w: 10, h: 58 },
        { k: 'bags', x: 428, y: 252, w: 10, h: 58 },
        { k: 'bld', x: 1015, y: 385, w: 70, h: 55 },
        { k: 'bld', x: 1165, y: 375, w: 80, h: 50 },
        { k: 'bld', x: 1005, y: 520, w: 62, h: 70 },
        { k: 'bld', x: 1180, y: 525, w: 75, h: 62 },
        { k: 'post', post: 'well', x: 1122, y: 470, r: 11 },
        { k: 'bags', x: 1088, y: 568, w: 64, h: 10 },
        { k: 'bags', x: 1242, y: 445, w: 10, h: 50 },
        { k: 'scrub', x: 170, y: 660, r: 26 },
        { k: 'scrub', x: 268, y: 630, r: 24 },
        { k: 'scrub', x: 340, y: 594, r: 28 },
        { k: 'scrub', x: 415, y: 560, r: 24 },
        { k: 'scrub', x: 482, y: 552, r: 27 },
        { k: 'scrub', x: 552, y: 518, r: 25 },
        { k: 'scrub', x: 612, y: 478, r: 28 },
        { k: 'scrub', x: 672, y: 440, r: 24 },
        { k: 'scrub', x: 732, y: 400, r: 27 },
        { k: 'scrub', x: 792, y: 362, r: 24 },
        { k: 'scrub', x: 852, y: 322, r: 26 },
        { k: 'scrub', x: 906, y: 282, r: 24 },
        { k: 'scrub', x: 962, y: 242, r: 26 },
        { k: 'scrub', x: 1015, y: 205, r: 22 },
        { k: 'scrub', x: 975, y: 470, r: 22 },
        { k: 'scrub', x: 1272, y: 520, r: 20 },
        { k: 'scrub', x: 1215, y: 645, r: 24 },
        { k: 'scrub', x: 1040, y: 642, r: 22 },
        { k: 'scrub', x: 180, y: 400, r: 24 },
        { k: 'scrub', x: 215, y: 458, r: 22 },
        { k: 'scrub', x: 150, y: 350, r: 20 },
        { k: 'scrub', x: 1335, y: 560, r: 24 },
        { k: 'scrub', x: 1385, y: 420, r: 22 },
        { k: 'scrub', x: 1302, y: 380, r: 20 },
        { k: 'scrub', x: 560, y: 820, r: 20 },
        { k: 'scrub', x: 880, y: 790, r: 22 },
        { k: 'rock', x: 600, y: 710, r: 22 },
        { k: 'rock', x: 720, y: 640, r: 18 },
        { k: 'rock', x: 905, y: 660, r: 26 },
        { k: 'rock', x: 1010, y: 770, r: 20 },
        { k: 'rock', x: 455, y: 505, r: 20 },
        { k: 'rock', x: 830, y: 520, r: 16 },
        { k: 'rock', x: 1310, y: 290, r: 26 },
        { k: 'rock', x: 1360, y: 700, r: 24 },
        { k: 'rock', x: 150, y: 560, r: 18 },
        { k: 'rock', x: 610, y: 300, r: 24 },
        { k: 'rock', x: 680, y: 190, r: 20 },
        { k: 'rock', x: 1150, y: 250, r: 18 },
        { k: 'rock', x: 1270, y: 810, r: 22 },
        { k: 'rock', x: 380, y: 720, r: 18 },
        { k: 'rock', x: 760, y: 770, r: 16 },
        { k: 'rock', x: 1000, y: 345, r: 14 },
        { k: 'rock', x: 1225, y: 700, r: 16 },
        { k: 'rock', x: 540, y: 400, r: 16 },
        { k: 'rock', x: 260, y: 780, r: 20 },
        { k: 'rock', x: 1440, y: 560, r: 18 },
        { k: 'rock', x: 100, y: 150, r: 20 },
        { k: 'pill', x: 878, y: 75, w: 42, h: 32, crew: 'mg' },
        { k: 'pill', x: 1165, y: 76, w: 42, h: 32, crew: 'mg' },
      ],
      points: [
        { id: 'mast', name: 'Radio Mast', x: 366, y: 272, r: 75, owner: 'olive' },
        { id: 'well', name: 'Well', x: 1122, y: 478, r: 80, owner: 'olive', shelled: true },
        { id: 'rally', name: 'Trucks', x: 580, y: 885, r: 70, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Mast garrison', key: 'M', men: [{ k: 'rifle', x: 322, y: 289 }, { k: 'rifle', x: 345, y: 289 }, { k: 'mg', x: 392, y: 289 }, { k: 'rifle', x: 415, y: 289 }, { k: 'rifle', x: 316, y: 268 }, { k: 'mg', x: 366, y: 262 }, { k: 'rifle', x: 347, y: 308 }] },
        { name: 'Well garrison', key: 'W', men: [{ k: 'rifle', x: 1092, y: 447 }, { k: 'rifle', x: 1158, y: 440 }, { k: 'rifle', x: 1075, y: 515 }, { k: 'rifle', x: 1172, y: 512 }, { k: 'mg', x: 1105, y: 557 }, { k: 'rifle', x: 1135, y: 557 }, { k: 'bazooka', x: 1150, y: 490 }] },
        { name: 'Patrol', key: 'P', men: [{ k: 'rifle', x: 640, y: 470 }, { k: 'rifle', x: 625, y: 480 }, { k: 'rifle', x: 655, y: 482 }, { k: 'mg', x: 661, y: 494 }, { k: 'rifle', x: 608, y: 478 }, { k: 'rifle', x: 673, y: 467 }], route: [{ x: 640, y: 470 }, { x: 900, y: 430 }, { x: 860, y: 580 }] },
      ],
      olive: [
        { when: { k: 'time', t: 60 }, who: { k: 'new', from: 1, rifles: 6, mg: 2, bazooka: 0, tanks: 0, truck: true }, do: { k: 'goal' }, banner: ['Olive counterattack', 'Trucks on the north road, and more behind them.'] },
        { when: { k: 'time', t: 120 }, who: { k: 'new', from: 2, rifles: 6, mg: 2, bazooka: 0, tanks: 0, truck: true }, do: { k: 'goal' }, mortars: true },
        { when: { k: 'time', t: 180 }, who: { k: 'new', from: 0, rifles: 6, mg: 0, bazooka: 0, tanks: 1, truck: true }, do: { k: 'goal' }, banner: ['Olive armor', 'A tank is coming. Call in bazookas.'] },
      ],
      anchors: { rally: { x: 580, y: 880 }, rifles1: { x: 470, y: 890 }, rifles2: { x: 690, y: 890 } },
      tape: { x: 240, y: 840, w: 680, h: 100 },
      entries: [{ x: 740, y: 15 }, { x: 1050, y: 15 }, { x: 1290, y: 15 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: {
        pitch: 'Take the Radio Mast and the Well, then hold both against olive reinforcements.',
        intro: 'Olive holds a dry wadi crossing. Take the Radio Mast on the western ridge and the Well in the village, then defend them against counter attacks.',
        tip: 'Watch for mortars and patrols.',
      },
      medals: { speed: [210, 220], carnage: [45, 43, 40], thrift: [10, 15, 20] },
      powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'para', 'air', 'heli'],
      standardPowers: ['uav', 'arty', 'air'],
      tier: 'easy',
      seeds: { map: 1977, ground: 42 },
    },
    {
      id: 'frost',
      name: 'Operation Frostbite',
      sub: 'Alpine pass',
      biome: 'alpine',
      size: { w: 1500, h: 950 },
      sectors: { xs: [270, 540, 815, 1140], ys: [260, 570, 780] },
      lines: [
        { k: 'road', w: 17, pts: [{ x: 70, y: 940 }, { x: 200, y: 890 }, { x: 330, y: 840 }, { x: 450, y: 770 }, { x: 540, y: 690 }, { x: 610, y: 600 }, { x: 660, y: 535 }, { x: 698, y: 507 }, { x: 788, y: 553 }, { x: 870, y: 540 }, { x: 960, y: 480 }, { x: 1050, y: 410 }, { x: 1140, y: 330 }, { x: 1230, y: 250 }, { x: 1290, y: 190 }, { x: 1322, y: 160 }] },
        { k: 'road', w: 13, pts: [{ x: 70, y: 940 }, { x: 200, y: 890 }, { x: 330, y: 840 }, { x: 450, y: 770 }, { x: 540, y: 690 }, { x: 610, y: 600 }, { x: 660, y: 535 }, { x: 698, y: 507 }, { x: 660, y: 430 }, { x: 700, y: 330 }, { x: 790, y: 250 }, { x: 880, y: 190 }, { x: 940, y: 160 }, { x: 1015, y: 150 }, { x: 1100, y: 170 }, { x: 1200, y: 175 }, { x: 1270, y: 165 }, { x: 1322, y: 160 }] },
        { k: 'ravine', w: 52, pts: [{ x: 1039, y: -20 }, { x: 1024, y: 30 }, { x: 1007, y: 80 }, { x: 988, y: 130 }, { x: 964, y: 180 }, { x: 936, y: 230 }, { x: 904, y: 280 }, { x: 869, y: 330 }, { x: 834, y: 380 }, { x: 800, y: 430 }, { x: 770, y: 480 }, { x: 743, y: 530 }, { x: 721, y: 580 }, { x: 703, y: 630 }, { x: 687, y: 680 }, { x: 672, y: 730 }, { x: 655, y: 780 }, { x: 635, y: 830 }, { x: 610, y: 880 }, { x: 581, y: 930 }, { x: 549, y: 980 }] },
      ],
      areas: [],
      crossings: [
        { k: 'bridge', x: 743, y: 530, r: 27, sappers: { at: [120, 340], from: 1 } },
        { k: 'ford', x: 979, y: 150, r: 39 },
      ],
      obstacles: [
        { k: 'bld', x: 1262, y: 72, w: 52, h: 38 },
        { k: 'bld', x: 1368, y: 88, w: 46, h: 42 },
        { k: 'post', post: 'flag', x: 1330, y: 128, r: 7 },
        { k: 'bags', x: 1290, y: 200, w: 58, h: 10 },
        { k: 'bags', x: 1372, y: 160, w: 10, h: 46 },
        { k: 'bags', x: 1250, y: 130, w: 10, h: 46 },
        { k: 'rock', x: 360, y: 712, r: 20 },
        { k: 'rock', x: 412, y: 706, r: 17 },
        { k: 'rock', x: 842, y: 622, r: 22 },
        { k: 'rock', x: 892, y: 616, r: 18 },
        { k: 'rock', x: 1060, y: 502, r: 20 },
        { k: 'rock', x: 1106, y: 506, r: 16 },
        { k: 'rock', x: 1170, y: 432, r: 20 },
        { k: 'rock', x: 690, y: 440, r: 17 },
        { k: 'rock', x: 560, y: 560, r: 18 },
        { k: 'rock', x: 1000, y: 300, r: 22 },
        { k: 'rock', x: 1220, y: 330, r: 18 },
        { k: 'scrub', x: 396, y: 670, r: 24 },
        { k: 'scrub', x: 876, y: 645, r: 24 },
        { k: 'scrub', x: 1090, y: 462, r: 22 },
        { k: 'scrub', x: 1202, y: 396, r: 22 },
        { k: 'scrub', x: 722, y: 410, r: 22 },
        { k: 'scrub', x: 520, y: 600, r: 22 },
        { k: 'scrub', x: 600, y: 760, r: 22 },
        { k: 'scrub', x: 1199, y: 663, r: 25 },
        { k: 'scrub', x: 549, y: 171, r: 23 },
        { k: 'scrub', x: 1041, y: 614, r: 26 },
        { k: 'scrub', x: 719, y: 107, r: 23 },
        { k: 'scrub', x: 36, y: 549, r: 28 },
        { k: 'scrub', x: 1336, y: 282, r: 27 },
        { k: 'scrub', x: 49, y: 342, r: 22 },
        { k: 'scrub', x: 153, y: 607, r: 25 },
        { k: 'scrub', x: 430, y: 366, r: 25 },
        { k: 'scrub', x: 301, y: 440, r: 23 },
        { k: 'scrub', x: 197, y: 197, r: 24 },
        { k: 'scrub', x: 1312, y: 886, r: 27 },
        { k: 'scrub', x: 906, y: 748, r: 20 },
        { k: 'scrub', x: 308, y: 590, r: 19 },
        { k: 'scrub', x: 1110, y: 670, r: 21 },
        { k: 'scrub', x: 155, y: 736, r: 22 },
        { k: 'scrub', x: 83, y: 229, r: 22 },
        { k: 'scrub', x: 1327, y: 700, r: 26 },
        { k: 'scrub', x: 873, y: 45, r: 21 },
        { k: 'scrub', x: 297, y: 744, r: 19 },
        { k: 'scrub', x: 987, y: 696, r: 20 },
        { k: 'scrub', x: 67, y: 41, r: 21 },
        { k: 'scrub', x: 454, y: 478, r: 19 },
        { k: 'scrub', x: 421, y: 532, r: 21 },
        { k: 'scrub', x: 676, y: 269, r: 19 },
        { k: 'scrub', x: 1101, y: 762, r: 20 },
        { k: 'scrub', x: 91, y: 457, r: 21 },
        { k: 'scrub', x: 818, y: 896, r: 22 },
        { k: 'scrub', x: 1427, y: 52, r: 19 },
        { k: 'scrub', x: 1452, y: 380, r: 27 },
        { k: 'scrub', x: 1465, y: 894, r: 18 },
        { k: 'scrub', x: 1432, y: 286, r: 20 },
        { k: 'scrub', x: 1039, y: 726, r: 22 },
        { k: 'scrub', x: 1202, y: 560, r: 23 },
        { k: 'scrub', x: 957, y: 374, r: 21 },
        { k: 'scrub', x: 389, y: 97, r: 25 },
        { k: 'scrub', x: 972, y: 558, r: 27 },
        { k: 'scrub', x: 1273, y: 583, r: 20 },
        { k: 'scrub', x: 420, y: 596, r: 25 },
        { k: 'scrub', x: 948, y: 827, r: 21 },
        { k: 'scrub', x: 1343, y: 535, r: 22 },
        { k: 'scrub', x: 1174, y: 492, r: 19 },
        { k: 'scrub', x: 746, y: 204, r: 20 },
        { k: 'scrub', x: 1304, y: 817, r: 21 },
        { k: 'scrub', x: 823, y: 90, r: 25 },
        { k: 'scrub', x: 536, y: 803, r: 23 },
        { k: 'rock', x: 422, y: 151, r: 17 },
        { k: 'rock', x: 1144, y: 115, r: 21 },
        { k: 'rock', x: 1351, y: 764, r: 23 },
        { k: 'rock', x: 558, y: 499, r: 19 },
        { k: 'rock', x: 481, y: 436, r: 15 },
        { k: 'rock', x: 377, y: 199, r: 21 },
        { k: 'rock', x: 473, y: 264, r: 25 },
        { k: 'rock', x: 1123, y: 886, r: 17 },
        { k: 'rock', x: 1460, y: 756, r: 22 },
        { k: 'rock', x: 1467, y: 669, r: 25 },
        { k: 'rock', x: 1209, y: 746, r: 15 },
        { k: 'rock', x: 263, y: 181, r: 16 },
        { k: 'rock', x: 1112, y: 257, r: 16 },
        { k: 'rock', x: 356, y: 371, r: 24 },
        { k: 'rock', x: 305, y: 62, r: 25 },
        { k: 'rock', x: 1289, y: 344, r: 25 },
        { k: 'rock', x: 992, y: 758, r: 16 },
        { k: 'rock', x: 1357, y: 604, r: 22 },
        { k: 'rock', x: 118, y: 84, r: 20 },
        { k: 'rock', x: 280, y: 640, r: 17 },
        { k: 'rock', x: 1401, y: 572, r: 18 },
        { k: 'rock', x: 1043, y: 836, r: 18 },
        { k: 'rock', x: 235, y: 113, r: 16 },
        { k: 'rock', x: 231, y: 502, r: 17 },
        { k: 'rock', x: 827, y: 151, r: 17 },
        { k: 'rock', x: 603, y: 138, r: 20 },
        { k: 'rock', x: 575, y: 295, r: 22 },
        { k: 'rock', x: 162, y: 366, r: 21 },
        { k: 'rock', x: 1239, y: 459, r: 17 },
        { k: 'rock', x: 780, y: 793, r: 20 },
      ],
      points: [
        { id: 'outpost', name: 'Outpost', x: 1330, y: 140, r: 82, owner: 'olive' },
      ],
      garrisons: [
        { name: 'Outpost garrison', key: 'O', men: [{ k: 'rifle', x: 1300, y: 120 }, { k: 'rifle', x: 1350, y: 112 }, { k: 'mg', x: 1312, y: 176 }, { k: 'rifle', x: 1360, y: 170 }, { k: 'rifle', x: 1330, y: 150 }, { k: 'mg', x: 1285, y: 150 }] },
        { name: 'Ridge ambush 1', key: 'X', men: [{ k: 'rifle', x: 372, y: 690 }, { k: 'rifle', x: 398, y: 692 }, { k: 'rifle', x: 420, y: 684 }, { k: 'rifle', x: 388, y: 660 }] },
        { name: 'Bridge ambush', key: 'X', men: [{ k: 'rifle', x: 850, y: 600 }, { k: 'mg', x: 880, y: 598 }, { k: 'rifle', x: 905, y: 600 }, { k: 'rifle', x: 870, y: 628 }, { k: 'rifle', x: 895, y: 630 }] },
        { name: 'Ridge ambush 2', key: 'X', men: [{ k: 'rifle', x: 1062, y: 482 }, { k: 'rifle', x: 1090, y: 486 }, { k: 'mg', x: 1110, y: 484 }, { k: 'rifle', x: 1085, y: 450 }] },
        { name: 'Ridge ambush 3', key: 'X', men: [{ k: 'rifle', x: 1170, y: 412 }, { k: 'rifle', x: 1196, y: 418 }, { k: 'rifle', x: 1210, y: 380 }, { k: 'rifle', x: 1180, y: 384 }] },
        { name: 'Track ambush', key: 'X', men: [{ k: 'rifle', x: 690, y: 420 }, { k: 'mg', x: 714, y: 424 }, { k: 'rifle', x: 728, y: 394 }] },
      ],
      olive: [
        { when: { k: 'time', t: 55 }, who: { k: 'new', from: 0, rifles: 4, mg: 0, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 115 }, who: { k: 'new', from: 2, rifles: 4, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 173 }, who: { k: 'new', from: 1, rifles: 5, mg: 1, bazooka: 2, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 229 }, who: { k: 'new', from: 0, rifles: 6, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 283 }, who: { k: 'new', from: 2, rifles: 7, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 335 }, who: { k: 'new', from: 1, rifles: 8, mg: 1, bazooka: 2, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 385 }, who: { k: 'new', from: 0, rifles: 8, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 433 }, who: { k: 'new', from: 2, rifles: 8, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 479 }, who: { k: 'new', from: 1, rifles: 8, mg: 1, bazooka: 2, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 523 }, who: { k: 'new', from: 0, rifles: 8, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 565 }, who: { k: 'new', from: 2, rifles: 8, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 607 }, who: { k: 'new', from: 1, rifles: 8, mg: 1, bazooka: 2, tanks: 0 }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 330, y: 880 }, rifles1: { x: 230, y: 900 }, rifles2: { x: 450, y: 880 } },
      tape: { x: 30, y: 830, w: 700, h: 105 },
      entries: [{ x: 750, y: 15 }, { x: 1485, y: 500 }, { x: 15, y: 450 }, { x: 1460, y: 30 }],
      goal: { type: 'escort', survive: 600, road: 0, trucks: 4, need: 2, targets: [], detour: 1, tankAt: 0.62, tankFrom: 3 },
      barrage: 150,
      waveSquad: 12,
      briefing: {
        pitch: 'Escort four supply trucks up a snowy pass to the hilltop outpost. At least two must make it.',
        intro: 'Four supply trucks have to get up an alpine pass to the hilltop outpost, which olive holds. Olive has dug in along the ridges above the road, and sappers will try to blow the bridge. At least two trucks must arrive, and the outpost must be khaki when they do.',
        tip: 'Send squads to the ridges ahead of the trucks, and hold the bridge in C2.',
      },
      medals: { speed: [540, 720], carnage: [1200, 900, 600], thrift: [1, 3, 5] },
      powers: ['uav', 'smoke', 'supply', 'arty', 'para'],
      standardPowers: ['smoke', 'arty', 'supply'],
      seeds: { map: 2024, ground: 2024 },
    },
    {
      id: 'c-mudlark',
      name: 'Operation Mudlark',
      sub: 'Bayou crossing',
      biome: 'swamp',
      size: { w: 1500, h: 950 },
      sectors: { xs: [300, 600, 900, 1200], ys: [240, 460, 710] },
      lines: [
        { k: 'river', w: 44, pts: [{ x: -10, y: 440 }, { x: 260, y: 475 }, { x: 520, y: 425 }, { x: 800, y: 470 }, { x: 1080, y: 430 }, { x: 1510, y: 465 }] },
        { k: 'road', w: 18, pts: [{ x: 760, y: 960 }, { x: 770, y: 760 }, { x: 800, y: 600 }, { x: 800, y: 470 }, { x: 790, y: 330 }, { x: 770, y: 160 }, { x: 760, y: -10 }] },
      ],
      areas: [
        { k: 'marsh', pts: [{ x: 60, y: 560 }, { x: 380, y: 545 }, { x: 470, y: 640 }, { x: 400, y: 790 }, { x: 150, y: 810 }, { x: 40, y: 700 }] },
        { k: 'marsh', pts: [{ x: 30, y: 90 }, { x: 250, y: 70 }, { x: 300, y: 180 }, { x: 200, y: 300 }, { x: 30, y: 280 }] },
        { k: 'marsh', pts: [{ x: 1250, y: 110 }, { x: 1470, y: 100 }, { x: 1480, y: 330 }, { x: 1300, y: 360 }, { x: 1220, y: 250 }] },
        { k: 'marsh', pts: [{ x: 950, y: 560 }, { x: 1200, y: 560 }, { x: 1260, y: 700 }, { x: 1100, y: 770 }, { x: 940, y: 690 }] },
        { k: 'water', pts: [{ x: 560, y: 600 }, { x: 660, y: 585 }, { x: 700, y: 660 }, { x: 620, y: 720 }, { x: 540, y: 680 }] },
      ],
      crossings: [{ k: 'ford', x: 260, y: 475, r: 40 }, { k: 'bridge', x: 800, y: 470, r: 36 }, { k: 'ford', x: 1300, y: 448, r: 40 }],
      obstacles: [
        { k: 'bld', x: 460, y: 180, w: 64, h: 48, enter: true },
        { k: 'bld', x: 330, y: 300, w: 56, h: 40 },
        { k: 'bld', x: 1040, y: 170, w: 70, h: 50 },
        { k: 'bld', x: 1170, y: 290, w: 64, h: 50, enter: true },
        { k: 'bags', x: 722, y: 392, w: 44, h: 10 },
        { k: 'bags', x: 836, y: 392, w: 44, h: 10 },
        { k: 'bags', x: 190, y: 400, w: 40, h: 10 },
        { k: 'bags', x: 1340, y: 380, w: 40, h: 10 },
        { k: 'rock', x: 600, y: 300, r: 20 },
        { k: 'rock', x: 950, y: 330, r: 22 },
        { k: 'rock', x: 880, y: 620, r: 20 },
        { k: 'rock', x: 560, y: 820, r: 18 },
        { k: 'rock', x: 1350, y: 700, r: 24 },
        { k: 'rock', x: 120, y: 420, r: 18 },
        { k: 'scrub', x: 300, y: 560, r: 24 },
        { k: 'scrub', x: 200, y: 640, r: 26 },
        { k: 'scrub', x: 420, y: 700, r: 22 },
        { k: 'scrub', x: 110, y: 180, r: 24 },
        { k: 'scrub', x: 230, y: 230, r: 22 },
        { k: 'scrub', x: 1300, y: 200, r: 24 },
        { k: 'scrub', x: 1400, y: 260, r: 22 },
        { k: 'scrub', x: 1050, y: 620, r: 24 },
        { k: 'scrub', x: 1150, y: 700, r: 22 },
        { k: 'scrub', x: 640, y: 380, r: 22 },
        { k: 'scrub', x: 900, y: 380, r: 24 },
        { k: 'scrub', x: 1000, y: 520, r: 22 },
        { k: 'scrub', x: 480, y: 520, r: 24 },
        { k: 'scrub', x: 650, y: 520, r: 22 },
        { k: 'scrub', x: 1420, y: 600, r: 26 },
        { k: 'scrub', x: 1250, y: 820, r: 22 },
        { k: 'scrub', x: 350, y: 860, r: 24 },
        { k: 'scrub', x: 980, y: 860, r: 22 },
        { k: 'scrub', x: 560, y: 140, r: 24 },
        { k: 'scrub', x: 900, y: 120, r: 22 },
        { k: 'scrub', x: 700, y: 250, r: 20 },
        { k: 'scrub', x: 860, y: 250, r: 20 },
      ],
      points: [
        { id: 'start', name: 'Landing', x: 770, y: 860, r: 60, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Fuel guard', key: 'F', men: [{ k: 'rifle', x: 380, y: 260 }, { k: 'mg', x: 440, y: 250 }, { k: 'rifle', x: 475, y: 200 }, { k: 'rifle', x: 505, y: 210 }, { k: 'rifle', x: 360, y: 220 }] },
        { name: 'Radio guard', key: 'R', men: [{ k: 'rifle', x: 1100, y: 280 }, { k: 'mg', x: 1160, y: 250 }, { k: 'rifle', x: 1190, y: 310 }, { k: 'rifle', x: 1210, y: 320 }, { k: 'bazooka', x: 1080, y: 240 }] },
        { name: 'Bridge post', key: 'B', men: [{ k: 'rifle', x: 760, y: 375 }, { k: 'mg', x: 790, y: 372 }, { k: 'rifle', x: 820, y: 375 }, { k: 'rifle', x: 800, y: 340 }] },
        { name: 'Barge crew', key: 'A', men: [{ k: 'rifle', x: 650, y: 120 }, { k: 'mg', x: 700, y: 130 }, { k: 'rifle', x: 730, y: 110 }, { k: 'bazooka', x: 670, y: 70 }, { k: 'rifle', x: 620, y: 90 }, { k: 'rifle', x: 740, y: 70 }] },
        { name: 'Fuel pickets', key: 'P', men: [{ k: 'rifle', x: 330, y: 360 }, { k: 'rifle', x: 360, y: 365 }, { k: 'mg', x: 520, y: 300 }, { k: 'rifle', x: 545, y: 305 }] },
        { name: 'Radio pickets', key: 'Q', men: [{ k: 'rifle', x: 1050, y: 330 }, { k: 'rifle', x: 1075, y: 335 }, { k: 'mg', x: 1240, y: 260 }, { k: 'rifle', x: 1000, y: 250 }] },
        { name: 'West ford watch', key: 'W', men: [{ k: 'rifle', x: 240, y: 390 }, { k: 'rifle', x: 265, y: 388 }, { k: 'rifle', x: 290, y: 392 }] },
        { name: 'East ford watch', key: 'E', men: [{ k: 'rifle', x: 1280, y: 370 }, { k: 'rifle', x: 1305, y: 368 }, { k: 'mg', x: 1330, y: 372 }] },
      ],
      olive: [
        { when: { k: 'time', t: 45 }, who: { k: 'new', from: 0, rifles: 5, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 100 }, who: { k: 'new', from: 1, rifles: 5, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 160 }, who: { k: 'new', from: 2, rifles: 6, mg: 0, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 220 }, who: { k: 'new', from: 0, rifles: 6, mg: 1, bazooka: 0, tanks: 1 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 280 }, who: { k: 'new', from: 1, rifles: 6, mg: 1, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 340 }, who: { k: 'new', from: 2, rifles: 7, mg: 1, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 400 }, who: { k: 'new', from: 0, rifles: 7, mg: 1, bazooka: 1, tanks: 1 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 460 }, who: { k: 'new', from: 1, rifles: 8, mg: 1, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 770, y: 880 }, rifles1: { x: 690, y: 870 }, rifles2: { x: 850, y: 870 } },
      tape: { x: 620, y: 800, w: 300, h: 140 },
      entries: [{ x: 760, y: 15 }, { x: 15, y: 300 }, { x: 1485, y: 300 }],
      goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Fuel dump', x: 410, y: 235 }, { name: 'Radio truck', x: 1130, y: 255 }, { name: 'Ammo barge', x: 690, y: 95 }] },
      briefing: { pitch: 'Cross the bayou and blow up the olive fuel dump, radio truck and ammo barge.', intro: 'Olive runs this stretch of bayou from a fuel dump in the west, a radio truck in the east and an ammo barge up the road. Get over the river at the bridge or the fords and destroy all three. Hold on to the landing: if olive takes it, you lose.', tip: 'Shell the targets, or put men on them with no olive close and they set charges.' },
      medals: { speed: [360, 540], carnage: [1000, 700, 400], thrift: [1, 3, 5] },
      powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'air', 'heli'],
      standardPowers: ['uav', 'arty', 'air'],
    },
    {
      id: 'c-spillway',
      name: 'Operation Spillway',
      sub: 'River barges',
      biome: 'swamp',
      size: { w: 1500, h: 950 },
      sectors: { xs: [300, 600, 920, 1200], ys: [300, 470, 700] },
      lines: [
        { k: 'river', w: 44, pts: [{ x: -10, y: 480 }, { x: 300, y: 452 }, { x: 620, y: 490 }, { x: 900, y: 462 }, { x: 1200, y: 492 }, { x: 1510, y: 468 }] },
        { k: 'road', w: 18, pts: [{ x: 760, y: 960 }, { x: 765, y: 760 }, { x: 760, y: 600 }, { x: 760, y: 476 }, { x: 760, y: 330 }, { x: 760, y: 150 }] },
        { k: 'road', w: 16, pts: [{ x: 1510, y: 700 }, { x: 1330, y: 640 }, { x: 1200, y: 560 }, { x: 1200, y: 492 }, { x: 1190, y: 380 }, { x: 1000, y: 300 }, { x: 800, y: 300 }] },
      ],
      areas: [
        { k: 'marsh', pts: [{ x: 60, y: 560 }, { x: 380, y: 545 }, { x: 470, y: 640 }, { x: 400, y: 790 }, { x: 150, y: 810 }, { x: 40, y: 700 }] },
        { k: 'marsh', pts: [{ x: 1250, y: 110 }, { x: 1470, y: 100 }, { x: 1480, y: 330 }, { x: 1300, y: 360 }, { x: 1220, y: 250 }] },
        { k: 'marsh', pts: [{ x: 950, y: 600 }, { x: 1120, y: 590 }, { x: 1150, y: 720 }, { x: 1000, y: 780 }, { x: 930, y: 700 }] },
        { k: 'water', pts: [{ x: 60, y: 110 }, { x: 230, y: 90 }, { x: 280, y: 200 }, { x: 180, y: 260 }, { x: 70, y: 220 }] },
      ],
      crossings: [{ k: 'ford', x: 300, y: 452, r: 40 }, { k: 'bridge', x: 760, y: 477, r: 34, broken: true }, { k: 'bridge', x: 1200, y: 492, r: 34, blow: true }],
      obstacles: [
        // the depot compound: sandbag walls all round, one gate on the road
        { k: 'bags', x: 600, y: 30, w: 320, h: 12 },
        { k: 'bags', x: 600, y: 30, w: 12, h: 250 },
        { k: 'bags', x: 908, y: 30, w: 12, h: 250 },
        { k: 'bags', x: 600, y: 268, w: 130, h: 12 },
        { k: 'bags', x: 790, y: 268, w: 130, h: 12 },
        { k: 'gate', x: 730, y: 267, w: 60, h: 14 },
        { k: 'bld', x: 640, y: 60, w: 60, h: 40 },
        { k: 'bld', x: 830, y: 190, w: 56, h: 44, enter: true },
        // the pillbox watching the broken bridge
        { k: 'bld', x: 560, y: 330, w: 56, h: 44, enter: true, blow: true },
        // mines on the far bank of the west ford
        { k: 'mines', x: 300, y: 378, r: 62 },
        { k: 'bags', x: 700, y: 560, w: 44, h: 10 },
        { k: 'bags', x: 800, y: 560, w: 44, h: 10 },
        { k: 'bags', x: 1150, y: 560, w: 40, h: 10 },
        { k: 'rock', x: 600, y: 620, r: 22 },
        { k: 'rock', x: 900, y: 650, r: 20 },
        { k: 'rock', x: 470, y: 400, r: 18 },
        { k: 'rock', x: 1000, y: 400, r: 22 },
        { k: 'rock', x: 1350, y: 780, r: 24 },
        { k: 'rock', x: 120, y: 420, r: 18 },
        { k: 'scrub', x: 300, y: 600, r: 24 },
        { k: 'scrub', x: 520, y: 700, r: 24 },
        { k: 'scrub', x: 1050, y: 840, r: 22 },
        { k: 'scrub', x: 450, y: 250, r: 24 },
        { k: 'scrub', x: 1080, y: 200, r: 24 },
        { k: 'scrub', x: 1400, y: 420, r: 22 },
        { k: 'scrub', x: 640, y: 420, r: 22 },
        { k: 'scrub', x: 880, y: 400, r: 22 },
        { k: 'scrub', x: 1300, y: 600, r: 24 },
        { k: 'scrub', x: 200, y: 860, r: 22 },
        { k: 'scrub', x: 980, y: 520, r: 20 },
        { k: 'scrub', x: 560, y: 520, r: 20 },
      ],
      points: [
        { id: 'start', name: 'Landing', x: 760, y: 860, r: 60, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Pillbox crew', key: 'P', men: [{ k: 'mg', x: 580, y: 345 }, { k: 'rifle', x: 600, y: 355 }, { k: 'rifle', x: 575, y: 362 }] },
        { name: 'Gate guard', key: 'G', men: [{ k: 'rifle', x: 730, y: 235 }, { k: 'mg', x: 760, y: 230 }, { k: 'rifle', x: 790, y: 235 }, { k: 'rifle', x: 760, y: 200 }] },
        { name: 'Depot crew', key: 'D', men: [{ k: 'rifle', x: 690, y: 160 }, { k: 'bazooka', x: 720, y: 130 }, { k: 'rifle', x: 850, y: 130 }, { k: 'rifle', x: 855, y: 210 }, { k: 'mg', x: 870, y: 220 }] },
        { name: 'Ford watch', key: 'F', men: [{ k: 'rifle', x: 270, y: 290 }, { k: 'rifle', x: 300, y: 285 }, { k: 'mg', x: 330, y: 292 }] },
        { name: 'East bridge post', key: 'E', men: [{ k: 'rifle', x: 1170, y: 420 }, { k: 'rifle', x: 1200, y: 415 }, { k: 'rifle', x: 1230, y: 420 }] },
      ],
      olive: [
        { when: { k: 'time', t: 60 }, who: { k: 'new', from: 0, rifles: 5, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 130 }, who: { k: 'new', from: 1, rifles: 5, mg: 0, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 200 }, who: { k: 'new', from: 2, rifles: 5, mg: 1, bazooka: 0, tanks: 1 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 270 }, who: { k: 'new', from: 0, rifles: 6, mg: 1, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 340 }, who: { k: 'new', from: 2, rifles: 6, mg: 1, bazooka: 0, tanks: 1 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 410 }, who: { k: 'new', from: 1, rifles: 7, mg: 1, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 760, y: 880 }, rifles1: { x: 680, y: 870 }, rifles2: { x: 840, y: 870 } },
      tape: { x: 610, y: 800, w: 300, h: 140 },
      entries: [{ x: 400, y: 15 }, { x: 1485, y: 250 }, { x: 1485, y: 700 }],
      goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Fuel barge', x: 680, y: 160 }, { name: 'Ammo barge', x: 840, y: 120 }] },
      briefing: { pitch: 'Get engineers over the river and blow the olive fuel and ammo barges in their walled depot.', intro: 'Olive has blown the road bridge and walled in its barge depot behind a gate. The west ford is mined, and the east bridge is the only way olive armor gets at you from the south-east. Bring engineers: rebuild the road bridge, clear the mines, open the gate, or blow the east bridge out from under them. Keep the landing: if olive takes it, you lose.', tip: 'Pick the engineers and hold on a bridge, gate or minefield. Keep riflemen round them: they only have pistols.' },
      medals: { speed: [480, 720], carnage: [900, 600, 350], thrift: [1, 3, 5] },
      // engineers for the map jobs, in place of one rifle squad
      roster: [{ id: 'rifles', start: true }, { id: 'engineer', start: true }, { id: 'mg' }, { id: 'bazooka' }, { id: 'tank' }, { id: 'flame' }],
      powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'air', 'heli'],
      standardPowers: ['uav', 'smoke', 'arty'],
    },
    {
      id: 'c-brickyard',
      name: 'Operation Brickyard',
      sub: 'Canal town',
      biome: 'urban',
      size: { w: 1500, h: 950 },
      sectors: { xs: [380, 750, 1120], ys: [300, 560, 780] },
      lines: [
        { k: 'river', w: 40, pts: [{ x: 190, y: -10 }, { x: 205, y: 300 }, { x: 190, y: 600 }, { x: 205, y: 960 }] },
        { k: 'road', w: 22, pts: [{ x: 750, y: 960 }, { x: 750, y: -10 }] },
        { k: 'road', w: 22, pts: [{ x: -10, y: 430 }, { x: 1510, y: 430 }] },
        { k: 'road', w: 20, pts: [{ x: 380, y: 120 }, { x: 380, y: 800 }] },
        { k: 'road', w: 20, pts: [{ x: 1120, y: 120 }, { x: 1120, y: 800 }] },
        { k: 'road', w: 20, pts: [{ x: 240, y: 170 }, { x: 1260, y: 170 }] },
        { k: 'road', w: 20, pts: [{ x: -10, y: 690 }, { x: 1260, y: 690 }] },
      ],
      areas: [
        { k: 'paved', pts: [{ x: 240, y: 96 }, { x: 1258, y: 96 }, { x: 1258, y: 768 }, { x: 240, y: 768 }] },
      ],
      crossings: [{ k: 'bridge', x: 199, y: 430, r: 36 }, { k: 'bridge', x: 194, y: 690, r: 36 }],
      obstacles: [
        { k: 'bld', x: 262, y: 192, w: 46, h: 70, enter: true },
        { k: 'bld', x: 312, y: 192, w: 48, h: 52 },
        { k: 'bld', x: 262, y: 346, w: 96, h: 60 },
        { k: 'bld', x: 262, y: 452, w: 46, h: 70, enter: true },
        { k: 'bld', x: 312, y: 452, w: 48, h: 52 },
        { k: 'bld', x: 262, y: 606, w: 96, h: 60 },
        { k: 'bld', x: 402, y: 192, w: 90, h: 56 },
        { k: 'bld', x: 640, y: 192, w: 88, h: 60, enter: true },
        { k: 'bld', x: 402, y: 350, w: 70, h: 58, enter: true },
        { k: 'bld', x: 660, y: 346, w: 68, h: 62 },
        { k: 'bld', x: 772, y: 192, w: 80, h: 60, enter: true },
        { k: 'bld', x: 870, y: 192, w: 110, h: 50 },
        { k: 'bld', x: 1000, y: 196, w: 98, h: 64, enter: true },
        { k: 'bld', x: 772, y: 330, w: 70, h: 78 },
        { k: 'bld', x: 870, y: 300, w: 120, h: 60 },
        { k: 'bld', x: 1010, y: 340, w: 88, h: 68, enter: true },
        { k: 'bld', x: 1142, y: 192, w: 96, h: 90, enter: true },
        { k: 'bld', x: 1142, y: 300, w: 96, h: 108 },
        { k: 'bld', x: 402, y: 452, w: 96, h: 70, enter: true },
        { k: 'bld', x: 520, y: 452, w: 90, h: 60 },
        { k: 'bld', x: 640, y: 452, w: 88, h: 66, enter: true },
        { k: 'bld', x: 402, y: 560, w: 120, h: 108 },
        { k: 'bld', x: 560, y: 600, w: 80, h: 68, enter: true },
        { k: 'bld', x: 660, y: 570, w: 68, h: 98 },
        { k: 'bld', x: 772, y: 452, w: 90, h: 62, enter: true },
        { k: 'bld', x: 880, y: 452, w: 100, h: 72 },
        { k: 'bld', x: 1000, y: 452, w: 98, h: 60, enter: true },
        { k: 'bld', x: 772, y: 560, w: 110, h: 108 },
        { k: 'bld', x: 900, y: 590, w: 80, h: 78, enter: true },
        { k: 'bld', x: 1000, y: 560, w: 98, h: 108 },
        { k: 'bld', x: 1142, y: 452, w: 96, h: 100 },
        { k: 'bld', x: 1142, y: 570, w: 96, h: 98, enter: true },
        { k: 'bld', x: 402, y: 108, w: 155, h: 40 },
        { k: 'bld', x: 573, y: 108, w: 155, h: 40, enter: true },
        { k: 'bld', x: 772, y: 108, w: 155, h: 40 },
        { k: 'bld', x: 943, y: 108, w: 155, h: 40, enter: true },
        { k: 'bld', x: 402, y: 712, w: 326, h: 40 },
        { k: 'bld', x: 772, y: 712, w: 326, h: 40 },
        { k: 'bags', x: 700, y: 500, w: 10, h: 40 },
        { k: 'bags', x: 790, y: 500, w: 10, h: 40 },
        { k: 'bags', x: 530, y: 270, w: 70, h: 10 },
        { k: 'rock', x: 560, y: 330, r: 14 },
        { k: 'rock', x: 120, y: 250, r: 20 },
        { k: 'rock', x: 1380, y: 600, r: 22 },
        { k: 'rock', x: 600, y: 850, r: 18 },
        { k: 'rock', x: 950, y: 830, r: 20 },
        { k: 'scrub', x: 90, y: 560, r: 24 },
        { k: 'scrub', x: 110, y: 780, r: 22 },
        { k: 'scrub', x: 1360, y: 250, r: 24 },
        { k: 'scrub', x: 1420, y: 780, r: 24 },
        { k: 'scrub', x: 1320, y: 880, r: 22 },
        { k: 'scrub', x: 470, y: 860, r: 22 },
        { k: 'scrub', x: 1040, y: 880, r: 24 },
        { k: 'scrub', x: 300, y: 880, r: 22 },
        { k: 'scrub', x: 1400, y: 120, r: 22 },
        { k: 'scrub', x: 80, y: 100, r: 22 },
        { k: 'scrub', x: 600, y: 310, r: 16 },
      ],
      points: [
        { id: 'square', name: 'Town Square', x: 750, y: 430, r: 60, owner: 'olive' },
        { id: 'works', name: 'Brickworks', x: 565, y: 300, r: 55, owner: 'olive' },
        { id: 'start', name: 'Motor pool', x: 750, y: 870, r: 60, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Square guard', key: 'S', men: [{ k: 'rifle', x: 790, y: 475 }, { k: 'mg', x: 815, y: 470 }, { k: 'rifle', x: 700, y: 480 }, { k: 'rifle', x: 680, y: 490 }, { k: 'rifle', x: 800, y: 380 }, { k: 'rifle', x: 700, y: 385 }] },
        { name: 'Brickworks crew', key: 'W', men: [{ k: 'rifle', x: 660, y: 220 }, { k: 'mg', x: 690, y: 230 }, { k: 'rifle', x: 430, y: 380 }, { k: 'rifle', x: 450, y: 390 }, { k: 'bazooka', x: 560, y: 260 }] },
        { name: 'Church snipers', key: 'C', men: [{ k: 'rifle', x: 1170, y: 220 }, { k: 'rifle', x: 1200, y: 240 }, { k: 'mg', x: 1190, y: 260 }] },
      ],
      olive: [
        { when: { k: 'time', t: 150 }, who: { k: 'new', from: 0, rifles: 4, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 220 }, who: { k: 'new', from: 2, rifles: 5, mg: 0, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 290 }, who: { k: 'new', from: 1, rifles: 5, mg: 1, bazooka: 0, tanks: 1 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 360 }, who: { k: 'new', from: 0, rifles: 6, mg: 1, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 430 }, who: { k: 'new', from: 2, rifles: 6, mg: 1, bazooka: 0, tanks: 1 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 500 }, who: { k: 'new', from: 1, rifles: 7, mg: 1, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 570 }, who: { k: 'new', from: 0, rifles: 7, mg: 1, bazooka: 1, tanks: 1 }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 750, y: 890 }, rifles1: { x: 660, y: 880 }, rifles2: { x: 840, y: 880 } },
      tape: { x: 600, y: 820, w: 300, h: 125 },
      entries: [{ x: 750, y: 15 }, { x: 15, y: 430 }, { x: 1485, y: 430 }],
      goal: { type: 'hold', survive: 600, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: { pitch: 'Take the Town Square and the Brickworks, then hold both through seven olive waves.', intro: 'Olive has fortified a canal town. Take the Town Square and the Brickworks yard, then hold them while olive counter-attacks down the streets from the north, the east, and over the canal bridges. Keep the motor pool: if olive takes it, you lose.', tip: 'Olive hides in the open buildings. Flamers and tanks burn and blast them out.' },
      medals: { speed: [720, 960], carnage: [1200, 900, 600], thrift: [1, 3, 5] },
      powers: ['uav', 'smoke', 'supply', 'arty', 'napalm', 'para', 'air', 'heli'],
      standardPowers: ['uav', 'smoke', 'arty'],
    },
    {
      id: 'c-wellhead',
      name: 'Operation Wellhead',
      sub: 'Oil fields',
      biome: 'desert',
      size: { w: 2400, h: 1600 },
      sectors: { xs: [360, 720, 1080, 1440, 1800, 2160], ys: [320, 640, 960, 1280] },
      lines: [
        { k: 'road', w: 18, pts: [{ x: 1317, y: 1610 }, { x: 1317, y: 1188 }, { x: 1360, y: 792 }, { x: 1332, y: 429 }, { x: 1346, y: -10 }] },
        { k: 'road', w: 14, pts: [{ x: 1360, y: 792 }, { x: 969, y: 825 }, { x: 860, y: 800 }] },
        // the escarpment: the camp sits up on it, out of reach but round either end (high side west)
        { k: 'cliff', w: 26, pts: [{ x: 760, y: 1200 }, { x: 700, y: 1000 }, { x: 740, y: 780 }, { x: 690, y: 560 }, { x: 730, y: 380 }] },
        // Hatchet Two's pen, far out west: barbed wire all the way round
        { k: 'wire', w: 14, pts: [{ x: 382, y: 720 }, { x: 361, y: 781 }, { x: 305, y: 818 }, { x: 235, y: 818 }, { x: 179, y: 781 }, { x: 158, y: 720 }, { x: 179, y: 659 }, { x: 235, y: 622 }, { x: 305, y: 622 }, { x: 361, y: 659 }, { x: 382, y: 720 }] },
        { k: 'wadi', w: 60, pts: [{ x: 2410, y: 1056 }, { x: 1955, y: 990 }, { x: 1665, y: 1138 }, { x: 1491, y: 1610 }] },
      ],
      areas: [],
      crossings: [],
      obstacles: [
        // the guard camp round Hatchet Two's pen
        { k: 'bld', x: 245, y: 650, w: 50, h: 36 },
        { k: 'bld', x: 470, y: 450, w: 60, h: 44, enter: true },
        { k: 'bld', x: 420, y: 960, w: 56, h: 40, enter: true },
        { k: 'bags', x: 500, y: 690, w: 12, h: 60 },
        { k: 'bags', x: 235, y: 470, w: 70, h: 10 },
        { k: 'bags', x: 235, y: 970, w: 70, h: 10 },
        { k: 'rock', x: 120, y: 500, r: 22 },
        { k: 'rock', x: 560, y: 980, r: 24 },
        { k: 'scrub', x: 620, y: 860, r: 26 },
        { k: 'scrub', x: 520, y: 460, r: 24 },
        { k: 'scrub', x: 140, y: 1000, r: 24 },
        { k: 'scrub', x: 760, y: 1200, r: 26 },
        { k: 'rock', x: 900, y: 1000, r: 22 },
        { k: 'scrub', x: 300, y: 1300, r: 24 },
        { k: 'scrub', x: 200, y: 250, r: 24 },
        // the pump station compound
        { k: 'bags', x: 1114, y: 116, w: 12, h: 248 },
        { k: 'bags', x: 1549, y: 116, w: 12, h: 248 },
        { k: 'bags', x: 1114, y: 363, w: 174, h: 12 },
        { k: 'bags', x: 1392, y: 363, w: 174, h: 12 },
        { k: 'bld', x: 1172, y: 148, w: 70, h: 50 },
        { k: 'bld', x: 1462, y: 132, w: 50, h: 40 },
        // the guardhouse and the pump house
        { k: 'bld', x: 1143, y: 264, w: 52, h: 40 },
        { k: 'bld', x: 1346, y: 248, w: 44, h: 40 },
        // tank berms: sandbag horseshoes, open at the back (north), crews dug in beside the tanks
        { k: 'bags', x: 1298, y: 531, w: 96, h: 12 },
        { k: 'bags', x: 1298, y: 455, w: 12, h: 76 },
        { k: 'bags', x: 1382, y: 455, w: 12, h: 76 },
        { k: 'bags', x: 1742, y: 636, w: 96, h: 12 },
        { k: 'bags', x: 1742, y: 560, w: 12, h: 76 },
        { k: 'bags', x: 1826, y: 560, w: 12, h: 76 },
        { k: 'bags', x: 1312, y: 836, w: 96, h: 12 },
        { k: 'bags', x: 1312, y: 760, w: 12, h: 76 },
        { k: 'bags', x: 1396, y: 760, w: 12, h: 76 },
        { k: 'rock', x: 969, y: 627, r: 24 },
        { k: 'rock', x: 1665, y: 594, r: 22 },
        { k: 'rock', x: 1085, y: 1072, r: 20 },
        { k: 'rock', x: 1592, y: 924, r: 24 },
        { k: 'rock', x: 2100, y: 495, r: 22 },
        { k: 'rock', x: 824, y: 1254, r: 20 },
        { k: 'rock', x: 1882, y: 1353, r: 22 },
        { k: 'scrub', x: 940, y: 1188, r: 22 },
        { k: 'scrub', x: 1143, y: 924, r: 22 },
        { k: 'scrub', x: 1491, y: 1023, r: 24 },
        { k: 'scrub', x: 1781, y: 776, r: 24 },
        { k: 'scrub', x: 2028, y: 1188, r: 22 },
        { k: 'scrub', x: 2216, y: 858, r: 24 },
        { k: 'scrub', x: 882, y: 462, r: 22 },
        { k: 'scrub', x: 1738, y: 297, r: 22 },
        { k: 'bags', x: 1970, y: 446, w: 145, h: 10 },
        { k: 'bld', x: 1926, y: 248, w: 40, h: 60 },
        { k: 'scrub', x: 2245, y: 1452, r: 22 },
      ],
      points: [
        { id: 'start', name: 'Staging', x: 1317, y: 1440, r: 60, owner: 'khaki', base: true },
      ],
      garrisons: [
        { name: 'Hatchet Two', key: 'H', ally: true, cut: true, men: [{ k: 'bazooka', x: 235, y: 705 }, { k: 'bazooka', x: 265, y: 703 }, { k: 'bazooka', x: 295, y: 712 }, { k: 'bazooka', x: 240, y: 740 }, { k: 'bazooka', x: 272, y: 742 }, { k: 'bazooka', x: 302, y: 745 }, { k: 'bazooka', x: 225, y: 770 }, { k: 'bazooka', x: 315, y: 680 }] },
        { name: 'Hatchet One', key: 'O', ally: true, cut: true, men: [{ k: 'bazooka', x: 1095, y: 1150 }, { k: 'bazooka', x: 1120, y: 1160 }] },
        { name: 'Camp guard', key: 'G', men: [{ k: 'rifle', x: 525, y: 680 }, { k: 'mg', x: 530, y: 715 }, { k: 'rifle', x: 530, y: 750 }, { k: 'rifle', x: 555, y: 695 }, { k: 'rifle', x: 555, y: 735 }] },
        { name: 'Camp house', key: 'C', men: [{ k: 'rifle', x: 490, y: 465 }, { k: 'mg', x: 510, y: 470 }, { k: 'rifle', x: 500, y: 485 }] },
        { name: 'South hut', key: 'U', men: [{ k: 'rifle', x: 440, y: 975 }, { k: 'mg', x: 455, y: 980 }, { k: 'rifle', x: 450, y: 990 }] },
        { name: 'Wire watch', key: 'W', men: [{ k: 'rifle', x: 240, y: 450 }, { k: 'rifle', x: 270, y: 450 }, { k: 'mg', x: 300, y: 455 }] },
        { name: 'Camp patrol', key: 'P', men: [{ k: 'rifle', x: 600, y: 560 }, { k: 'rifle', x: 620, y: 565 }, { k: 'rifle', x: 610, y: 585 }, { k: 'rifle', x: 630, y: 585 }], route: [{ x: 600, y: 560 }, { x: 600, y: 900 }, { x: 380, y: 1060 }, { x: 100, y: 1000 }, { x: 80, y: 420 }, { x: 380, y: 380 }] },
        { name: 'Pump tank', key: 'T', men: [{ k: 'tank', x: 1346, y: 495 }] },
        { name: 'Pump berm', key: 'M', men: [{ k: 'rifle', x: 1324, y: 460 }, { k: 'rifle', x: 1368, y: 460 }] },
        { name: 'West armor patrol', key: 'A', men: [{ k: 'tank', x: 1027, y: 478 }], route: [{ x: 1027, y: 478 }, { x: 1143, y: 660 }, { x: 1230, y: 544 }] },
        { name: 'East armor patrol', key: 'B', men: [{ k: 'tank', x: 1665, y: 462 }], route: [{ x: 1665, y: 462 }, { x: 1520, y: 660 }, { x: 1448, y: 528 }] },
        { name: 'Rack tank', key: 'J', men: [{ k: 'tank', x: 1790, y: 600 }] },
        { name: 'Road tank', key: 'D', men: [{ k: 'tank', x: 1360, y: 800 }] },
        { name: 'Rack berm', key: 'N', men: [{ k: 'rifle', x: 1768, y: 565 }, { k: 'rifle', x: 1812, y: 565 }] },
        { name: 'Station guard', key: 'S', men: [{ k: 'rifle', x: 1172, y: 297 }, { k: 'mg', x: 1230, y: 314 }, { k: 'rifle', x: 1360, y: 272 }, { k: 'rifle', x: 1382, y: 280 }, { k: 'rifle', x: 1491, y: 280 }, { k: 'bazooka', x: 1462, y: 165 }] },
        { name: 'Rack guard', key: 'K', men: [{ k: 'rifle', x: 1984, y: 396 }, { k: 'mg', x: 2042, y: 412 }, { k: 'rifle', x: 2100, y: 396 }, { k: 'rifle', x: 2071, y: 248 }] },
        { name: 'Road post', key: 'R', men: [{ k: 'rifle', x: 1317, y: 891 }, { k: 'mg', x: 1360, y: 899 }, { k: 'rifle', x: 1404, y: 891 }, { k: 'rifle', x: 1433, y: 904 }] },
      ],
      olive: [
        { when: { k: 'time', t: 60 }, who: { k: 'new', from: 0, rifles: 4, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 140 }, who: { k: 'new', from: 1, rifles: 5, mg: 0, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 220 }, who: { k: 'new', from: 2, rifles: 5, mg: 1, bazooka: 0, tanks: 0 }, do: { k: 'goal' } },
        { when: { k: 'time', t: 300 }, who: { k: 'new', from: 0, rifles: 5, mg: 1, bazooka: 1, tanks: 0 }, do: { k: 'goal' } },
      ],
      anchors: { rally: { x: 1317, y: 1460 }, rifles1: { x: 1201, y: 1444 }, rifles2: { x: 1433, y: 1444 } },
      tape: { x: 1150, y: 1330, w: 340, h: 200 },
      entries: [{ x: 1346, y: 15 }, { x: 2385, y: 198 }, { x: 1810, y: 15 }],
      goal: { type: 'destroy', survive: 600, road: 0, trucks: 3, need: 2, targets: [{ name: 'Pump station', x: 1275, y: 305 }, { name: 'Fuel farm', x: 1448, y: 248 }, { name: 'Loading rack', x: 2042, y: 314 }] },
      briefing: {
        pitch: 'Blow up the junta pump station, fuel farm and loading rack. Five tanks guard them, and you have no bazookas. Two Hatchet teams do.',
        intro: 'The junta fuels its armor from the oil fields: a pump station, a fuel farm and a loading rack, with five tanks on guard. We have no bazookas and no tanks to spare. Two loyal bazooka teams are cut off out there. Hatchet One is pinned down by the road, just ahead of you. Hatchet Two is penned behind barbed wire at a guarded camp far out west, past the cliffs. Free them and they will hunt the tanks for you. Then blow the targets. Keep the staging area: if olive takes it, you lose.',
        tip: 'Hatchet One alone may not be enough. For Hatchet Two, clear the camp guards first, then send engineers to cut the wire.',
      },
      medals: { speed: [450, 600], carnage: [900, 600, 350], thrift: [1, 3, 5] },
      powers: ['uav', 'smoke', 'supply', 'arty', 'napalm'],
      standardPowers: ['uav', 'smoke', 'arty'],
      specials: ['mg', 'flame', 'engineer'],
      tier: 'medium',
    },
  ],
}
