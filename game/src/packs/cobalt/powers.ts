// How each support power looks, sounds and reads: names, words, colours, sounds and the HUD
// icon. The numbers (damage, cooldowns, costs) live in stats.ts. The powers lab (/powers/)
// tunes both; its Send to game button writes the changed keys back into these files.
//
// Words may name a stat in braces, e.g. {duration}: it is filled in from STATS.powers, so
// the text never drifts from the numbers. A list (the paratroopers' men) gives its length.
import { STATS, type PowerId } from '../../data/stats'

/** One drawing part of a flying machine, in its own units (before the machine's scale). Machines face up (nose at -y).
 *  ellipse: x,y = centre, w,h = half-width, half-height. rect: x,y = top-left corner, w,h = size, r = corner rounding. */
export interface MachinePart {
  s: 'ellipse' | 'rect'
  x: number; y: number; w: number; h: number
  r?: number
  col?: string        // fill; leave out for the machine's own colour (the Look tab's plane / drone / gunship colour)
  line?: boolean      // outlined
  top?: boolean       // only drawn on the machine itself, not in its shadow
}
export interface Shadow { x: number; y: number; alpha: number }
/** How a power's effects are drawn and how fast they move. Numbers are pixels, seconds or 0-1 shares. Visuals only: nothing here changes damage or rules. */
export interface Visuals {
  machine?: { scale: number; stroke: string; lineWidth: number; shadow: Shadow; parts: MachinePart[] }   // the plane / drone / gunship
  orbit?: { radius: number; speed: number }                                                       // UAV drone circling
  ring?: { alpha: number; dash: number; width: number }                                           // UAV ring
  rotor?: { radius: number; spin: number; discAlpha: number; bladeWidth: number; hub: number }    // gunship rotor
  bob?: number                                                                                    // gunship hover bob
  cloud?: { puffs: number; near: number; reach: number; size: number; sizeVar: number; bloom: number; fadeOut: number; alpha: number; mid: number; drift: number }
  fire?: { flames: number; reach: number; size: number; wobble: number; flicker: number; coreAlpha: number; flameAlpha: number; fadeOut: number; turn: number }
  chute?: { height: number; sway: number; grow: number; canopy: number; cord: number; load: number; shadow: number }
  warn?: { lead: number; radius: number; shrink: number; width: number }          // ring that closes in on where a shell or bomb will land
}

export interface PowerLook {
  name: string        // full name: briefing, quartermaster, tooltips
  short: string       // short button label
  key: string         // keyboard shortcut
  what: string        // one line under its name on the requisition form
  hint: string        // the line shown while the power is armed (may use <b>)
  radio: string       // HQ's radio line when it's called
  callout: string     // the word that floats over the map where it lands
  color: string       // callout colour
  sound: string       // sound played when it's called ('' = none), from data/sounds.ts
  icon: string        // HUD button icon: one SVG path on a 24x24 grid, stroked
  // visuals on the map
  ring?: string       // UAV ring + drone, artillery warning rings
  cloud?: string      // smoke cloud
  flame?: string      // napalm flames (outer)
  core?: string       // napalm flames (hot centre)
  canopy?: string     // parachutes
  crate?: string      // supply crate
  plane?: string      // the plane that flies over
  heli?: string       // the gunships
  landed?: string     // callout when it lands (supply, paras)
  landedRadio?: string
  visuals: Visuals
}

export const POWERS: Record<PowerId, PowerLook> = {
  uav: {
    name: 'Scan drone', short: 'Scan', key: 'u',
    what: 'Reveals the enemy in a wide circle for {duration} s',
    hint: '<b>Scan drone:</b> tap the map. A drone shows every enemy soldier in a wide ring for {duration} seconds.',
    radio: 'Scan drone up. Marking everything under it.', callout: 'SCAN', color: '#9fb7c9', sound: 'drone',
    icon: 'M12 3v17M2 10l10 2 10-2M8 20l4-1.5 4 1.5',
    ring: '#9fb7c9',
    visuals: {
      machine: { scale: 1, stroke: '#4b5d6b', lineWidth: 1, shadow: { x: 16, y: 22, alpha: 0.22 }, parts: [
        { s: 'ellipse', x: 0, y: 0, w: 3, h: 10, line: true },
        { s: 'rect', x: -14, y: -2, w: 28, h: 4, r: 2, line: true },
      ] },
      orbit: { radius: 70, speed: 0.8 },
      ring: { alpha: 0.45, dash: 6, width: 1.5 },
    },
  },
  smoke: {
    name: 'Smoke', short: 'Smoke', key: 's',
    what: 'A smoke cloud that blocks sight for {duration} s',
    hint: '<b>Smoke:</b> tap the map. A cloud there blocks sight for about {duration} seconds.',
    radio: 'Smoke out. You have cover for twenty seconds.', callout: 'SMOKE', color: '#c9c3b2', sound: 'pop',
    icon: 'M2 14a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M7 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0M12.8 13a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0M17.8 15a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0M2 20h20',
    cloud: '#dedacd',
    visuals: {
      cloud: { puffs: 11, near: 20, reach: 38, size: 26, sizeVar: 14, bloom: 1.2, fadeOut: 3, alpha: 0.78, mid: 0.5, drift: 0.05 },
    },
  },
  supply: {
    name: 'Supply drop', short: 'Supply', key: 'c',
    what: 'Heals men nearby, call-ins ready sooner',
    hint: '<b>Supply drop:</b> tap where your men are. Heals them, and fresh squads and specials are ready {specialCooldownCut} s sooner.',
    radio: 'Supply crate on the way. Gather round it.', callout: 'SUPPLY DROP', color: '#a9e4ff', sound: 'plane',
    icon: 'M4 9a8 6 0 0116 0zM4 9l5 7M20 9l-5 7M12 9v7M8 16h8v6H8z',
    canopy: '#dff1fa', crate: '#5f86ad', landed: 'SPECIALS SOONER', landedRadio: 'Supplies down. Patch up and reload.',
    visuals: {
      chute: { height: 90, sway: 3, grow: 0.8, canopy: 10, cord: 12, load: 3.4, shadow: 0.35 },
    },
  },
  arty: {
    name: 'Artillery', short: 'Arty', key: 'z',
    what: '{shells} shells around a spot',
    hint: '<b>Artillery:</b> tap the map, or drag out to size the ring. {shells} shells land inside it.',
    radio: 'Artillery on the way. Heads down.', callout: 'ARTILLERY INBOUND', color: '#e27a3b', sound: '',
    icon: 'M4.5 17a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0M10.5 14.5L21 6M3 21l5-4M13 20l-5-3',
    ring: '#e27a3b',
    visuals: {
      warn: { lead: 1.6, radius: 48, shrink: 0.6, width: 2 },
    },
  },
  napalm: {
    name: 'Plasma run', short: 'Plasma', key: 'n',
    what: 'A line of fire that melts anyone in it',
    hint: '<b>Plasma run:</b> press and slide the way the plane flies. A tap: from the south.',
    radio: 'Plasma run inbound from the {from}. Keep your men out of that line.', callout: 'PLASMA', color: '#e27a3b', sound: 'plane',
    icon: 'M3 20h18M6 20c-2-3 0-5 1-7 1 2 2 2 2 2 0-3 1-5 3-7 0 3 3 5 3 8 1-1 1-2 1-3 2 2 3 4 2 7',
    flame: '#8a5cff', core: '#e8d8ff', plane: '#d8e4ec',
    visuals: {
      machine: { scale: 1.6, stroke: '#4a5e70', lineWidth: 1.2, shadow: { x: 34, y: 46, alpha: 0.25 }, parts: [
        { s: 'ellipse', x: 0, y: 0, w: 5, h: 20, line: true },
        { s: 'rect', x: -26, y: -6, w: 52, h: 9, r: 3, line: true },
        { s: 'rect', x: -10, y: 14, w: 20, h: 5, r: 2 },
      ] },
      fire: { flames: 7, reach: 0.55, size: 0.45, wobble: 0.15, flicker: 9, coreAlpha: 0.9, flameAlpha: 0.75, fadeOut: 2, turn: 0.7 },
    },
  },
  para: {
    name: 'Drop troops', short: 'Drop', key: 'p',
    what: '{men} men drop in where you tap',
    hint: '<b>Drop troops:</b> tap the map. {men} men drop there and hold it.',
    radio: 'Drop troops inbound. Five men, no reinforcements for them.', callout: 'DROP TROOPS', color: '#a9e4ff', sound: 'plane',
    icon: 'M3 11a9 7 0 0118 0zM3 11l9 7 9-7M12 11v7M12 18v4',
    canopy: '#dff1fa', plane: '#d8e4ec', landed: 'DROP TROOPS DOWN', landedRadio: 'On the ground! Holding here.',
    visuals: {
      machine: { scale: 1.6, stroke: '#4a5e70', lineWidth: 1.2, shadow: { x: 34, y: 46, alpha: 0.25 }, parts: [
        { s: 'ellipse', x: 0, y: 0, w: 5, h: 20, line: true },
        { s: 'rect', x: -26, y: -6, w: 52, h: 9, r: 3, line: true },
        { s: 'rect', x: -10, y: 14, w: 20, h: 5, r: 2 },
      ] },
      chute: { height: 90, sway: 3, grow: 0.8, canopy: 10, cord: 12, load: 3.4, shadow: 0.35 },
    },
  },
  air: {
    name: 'Airstrike', short: 'Air', key: 'x',
    what: 'A line of {bombs} big bombs',
    hint: '<b>Airstrike:</b> press and slide the way the bomber flies. A tap: from the south.',
    radio: 'Fighter-bomber inbound from the {from}.', callout: 'AIRSTRIKE', color: '#e27a3b', sound: 'plane',
    icon: 'M12 2l2 7 8 4v2l-8-2-1 6 3 2v1l-4-1-4 1v-1l3-2-1-6-8 2v-2l8-4z',
    plane: '#d8e4ec',
    visuals: {
      machine: { scale: 1.6, stroke: '#4a5e70', lineWidth: 1.2, shadow: { x: 34, y: 46, alpha: 0.25 }, parts: [
        { s: 'ellipse', x: 0, y: 0, w: 5, h: 20, line: true },
        { s: 'rect', x: -26, y: -6, w: 52, h: 9, r: 3, line: true },
        { s: 'rect', x: -10, y: 14, w: 20, h: 5, r: 2 },
      ] },
      warn: { lead: 1.6, radius: 48, shrink: 0.6, width: 2 },
    },
  },
  heli: {
    name: 'Gunships', short: 'Helis', key: 'v',
    what: '{helis} gunships hose a spot for {duration} s',
    hint: '<b>Gunships:</b> tap the map. {helis} gunships hover there and shoot every enemy soldier in the circle, then fly home.',
    radio: 'Gunships lifting off. Keep their heads down.', callout: 'GUNSHIPS', color: '#e27a3b', sound: 'rotor',
    icon: 'M2 6h14M9 6v3M5 9h8a4 4 0 014 4v1H8a3 3 0 01-3-3zM17 12h5l1-3M8 14v3h8v-3M6 17h12',
    ring: '#e27a3b', heli: '#b9c7d1', landedRadio: 'Gunship on station. Lighting them up!',
    visuals: {
      machine: { scale: 1, stroke: '#4a5e70', lineWidth: 1.1, shadow: { x: 5, y: 4, alpha: 0.25 }, parts: [
        { s: 'ellipse', x: 0, y: 0, w: 6, h: 11, line: true },
        { s: 'rect', x: -1.6, y: 8, w: 3.2, h: 16, r: 1.5, line: true },
        { s: 'rect', x: -5, y: 22, w: 10, h: 2.6, r: 1 },
        { s: 'ellipse', x: 0, y: -5, w: 4, h: 4.5, col: 'rgba(60,70,60,.75)', top: true },
        { s: 'rect', x: -8.5, y: -2, w: 2.4, h: 7, r: 1, col: '#3a3528', top: true },
        { s: 'rect', x: 6.1, y: -2, w: 2.4, h: 7, r: 1, col: '#3a3528', top: true },
      ] },
      rotor: { radius: 17, spin: 28, discAlpha: 0.12, bladeWidth: 1.8, hub: 1.8 },
      bob: 2,
    },
  },
}

/** Fills {stat} names in a power's words from STATS.powers (lists give their length). */
export function fill(k: PowerId, text: string, extra: Record<string, string> = { from: 'south' }): string {
  const P = STATS.powers[k] as Record<string, unknown>
  return text.replace(/\{(\w+)\}/g, (m, f) => { const v = f in extra ? extra[f] : P[f]; return Array.isArray(v) ? String(v.length) : v == null ? m : String(v) })
}
/** One power's words with its numbers filled in. */
export function powerText(k: PowerId) {
  const L = POWERS[k]
  return { name: L.name, short: L.short, key: L.key, what: fill(k, L.what), hint: fill(k, L.hint), radio: fill(k, L.radio) }
}
