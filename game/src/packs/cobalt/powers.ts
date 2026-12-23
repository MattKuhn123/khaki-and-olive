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
    name: 'Orbital scan', short: 'Scan', key: 'u',
    what: 'Shows every machine in a wide circle for {duration} s',
    hint: '<b>Orbital scan:</b> tap the map. A ring opens from there and shows every machine inside it for {duration} seconds.',
    radio: 'Scanning from orbit. Marking everything under it.', callout: 'SCAN', color: '#ff5a54', sound: 'drone',
    icon: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M7.5 12a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0M12 12L18.4 5.6M12 1v3M12 20v3',
    ring: '#5fe0ff',
    visuals: {},
  },
  smoke: {
    name: 'Shield dome', short: 'Shield', key: 's',
    what: 'Stops shots coming in for {duration} s. Your men still shoot out',
    hint: '<b>Shield dome:</b> tap where your men are. Nothing gets in for {duration} seconds, and they can shoot out.',
    radio: 'Shield is up. Stay under it and keep firing.', callout: 'SHIELD UP', color: '#5fc8ff', sound: 'shieldUp',
    icon: 'M3 18a9 9 0 0118 0M1 18h22M7 18a5 9 0 015-9a5 9 0 015 9M12 5V2M5 7L3 5M19 7l2-2',
    visuals: {},
  },
  supply: {
    name: 'Supply pod', short: 'Supply', key: 'c',
    what: 'Heals men nearby, call-ins ready sooner',
    hint: '<b>Supply pod:</b> tap where your men are. Heals them, and fresh squads and specials are ready {specialCooldownCut} s sooner.',
    radio: 'Supply pod coming down. Stand clear, then gather round.', callout: 'SUPPLY POD', color: '#7dffc8', sound: 'podFall',
    icon: 'M8 18V9l2-3h4l2 3v9zM8 14l-3 6M16 14l3 6M12 10v5M9.5 12.5h5M9 1v2M15 1v2M12 1v3',
    landed: 'SPECIALS SOONER', landedRadio: 'Pod is down. Patch up and reload.',
    visuals: {},
  },
  arty: {
    name: 'Orbital strike', short: 'Strike', key: 'z',
    what: '{shells} beams from orbit around a spot',
    hint: '<b>Orbital strike:</b> tap the map, or drag out to size the ring. {shells} beams stab down inside it.',
    radio: 'Orbital strike locked. Heads down.', callout: 'ORBITAL STRIKE', color: '#7fd8ff', sound: 'charge',
    icon: 'M7 1v13M12 1v18M17 1v11M4 16a3 1.5 0 1 0 6 0M9 21a3 1.5 0 1 0 6 0M14 14a3 1.5 0 1 0 6 0',
    ring: '#5fc8ff',
    visuals: {},
  },
  napalm: {
    name: 'EMP', short: 'EMP', key: 'n',
    what: 'Freezes every machine in the circle for {burn} s',
    hint: '<b>EMP:</b> tap the map. Every machine in the circle freezes for {burn} seconds, Juggernauts too.',
    radio: 'EMP charging. Hit them while they are frozen.', callout: 'EMP', color: '#7db4ff', sound: 'charge',
    icon: 'M13 6l-4 7h5l-3 6M5 5a10 10 0 000 14M19 5a10 10 0 010 14M12 1v2M12 21v2',
    visuals: {},
  },
  para: {
    name: 'Drop troops', short: 'Drop', key: 'p',
    what: '{men} men land in pods that crush what is under them',
    hint: '<b>Drop troops:</b> tap the map, on the machines if you like. {men} men land there in pods and hold it.',
    radio: 'Drop pods away. Five men, no reinforcements for them.', callout: 'DROP TROOPS', color: '#5fc8ff', sound: 'podFall',
    icon: 'M4 15V9l1.5-2h2L9 9v6zM15 15V9l1.5-2h2L20 9v6zM9.5 22v-6l1.5-2h2l1.5 2v6zM6.5 1v3M17.5 1v3M12 6v5',
    landed: 'DROP TROOPS DOWN', landedRadio: 'Boots on the ground! Holding here.',
    visuals: {},
  },
  air: {
    name: 'Beam sweep', short: 'Sweep', key: 'x',
    what: 'One huge beam burns along a line you draw',
    hint: '<b>Beam sweep:</b> press and slide the way the beam should go. A tap: from the south.',
    radio: 'Beam coming in from the {from}. Keep your men out of that line.', callout: 'BEAM SWEEP', color: '#5fc8ff', sound: 'charge',
    icon: 'M9 1L5 15M13 1L9 15M3.5 17.5a4 2 0 1 0 7 0M12 18h10M19 15l3 3-3 3',
    visuals: {},
  },
  heli: {
    name: 'Sentry turret', short: 'Turret', key: 'v',
    what: 'A gun lands where you tap and guards it for {duration} s',
    hint: '<b>Sentry turret:</b> tap the map. A gun lands there and shoots every machine in the circle for {duration} seconds.',
    radio: 'Sentry turret coming down.', callout: 'SENTRY TURRET', color: '#5fe0ff', sound: 'podFall',
    icon: 'M6 12V8l2-3h7l2 3v4zM17 7h6M17 10h6M9 12l-1 4h7l-1-4M8 16l-4 6M15 16l4 6M11.5 16v5',
    ring: '#5fe0ff',
    visuals: {},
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
