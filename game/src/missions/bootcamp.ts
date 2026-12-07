// Boot camp: the tutorial. A short live fight on the Sandbox ground where Command walks you
// through every mechanic, one step at a time. Each step waits until you've done it, and the
// mission's coach() tells the screen which button or map spot to light up meanwhile.
// It is its own entry above the campaigns (not in CAMPAIGNS), it can't be lost, and it has no medals.
import { MAPS } from '../data/maps'
import { STATS, type UnitKind } from '../data/stats'
import type { Pt } from '../sim/geom'
import { centroid, type Sim } from '../sim/sim'
import { sameSector, sectorCenter, sectorName, type Sector } from '../sim/sectors'
import type { Squad } from '../sim/types'
import { sandbox } from './sandbox'
import type { Chip, Coach, MissionDef } from './types'

const M = () => MAPS.sandbox

/** The steps, in order. Each one starts with a line from Command and ends when its done() is true. */
export const BOOT_STEPS = ['attack', 'rifles', 'tank', 'engineer', 'nest', 'flare', 'air', 'defend', 'fallback'] as const
export type BootStep = (typeof BOOT_STEPS)[number] | 'done'

/** Where each step's olive troops stand (Sandbox ground: B3 is just north of the trucks). */
export const BOOT_SPOTS = {
  attack: [{ x: 730, y: 660 }, { x: 760, y: 672 }, { x: 790, y: 660 }],
  tank: { x: 1110, y: 690 },
  /** A roadblock across the east track for the engineers to open */
  gate: { x: 872, y: 680, w: 16, h: 52 },
  nest: [{ x: 300, y: 670 }, { x: 325, y: 660 }, { x: 350, y: 672 }],
  flare: [{ x: 720, y: 470 }, { x: 745, y: 480 }, { x: 770, y: 470 }, { x: 745, y: 455 }],
  air: [{ x: 1040, y: 470 }, { x: 1068, y: 470 }, { x: 1096, y: 470 }, { x: 1124, y: 470 }, { x: 1152, y: 470 }, { x: 1180, y: 470 }],
}
/** Seconds between one step ending and the next starting. */
export const BOOT_GAP = 2.5

const khakiSquads = (sim: Sim) => sim.squads.filter(q => q.side === 'khaki' && q.role !== 'convoy' && sim.aliveOf(q).length)
const olive = (sim: Sim, at: Pt[], kinds: UnitKind[], name: string) =>
  sim.makeSquad('olive', 'olive', name, 'X', at.map(p => sim.world.openPoint(p.x, p.y)), kinds, { ai: 'garrison' })
const wiped = (sim: Sim, sq?: Squad) => !sq || !sim.aliveOf(sq).length
const where = (sim: Sim, sq: Squad): Pt => { const al = sim.aliveOf(sq); return al.length ? centroid(al) : sq.home }
const ordered = (sim: Sim, s: Sector, goal: 'attack' | 'defend') => khakiSquads(sim).some(q => sameSector(q.order.sector, s) && q.order.goal === goal)

/** A living special squad (the bazookas from the tank drill, say), if any. */
const specialSquad = (sim: Sim) => khakiSquads(sim).find(q => q.role === 'special' && sim.aliveOf(q).length)

const START: Record<Exclude<BootStep, 'done'>, (sim: Sim) => void> = {
  attack(sim) {
    sim.ms.foe = olive(sim, BOOT_SPOTS.attack, ['rifle', 'rifle', 'rifle'], 'Olive scouts')
    sim.alert('CMD', `Welcome to boot camp, troops. Olive scouts in ${sectorName(sim.sectorOf(BOOT_SPOTS.attack[1]))}. Pick Rifles 1 and attack that sector!`, 'drill', true)
  },
  rifles(sim) { sim.alert('CMD', 'Riflemen never run out. The dead stay dead, but you can always call a fresh squad. Call one now!', 'drill', true) },
  tank(sim) {
    sim.ms.foe = sim.makeSquad('olive', 'olive', 'Olive tank', 'X', [sim.world.openPoint(BOOT_SPOTS.tank.x, BOOT_SPOTS.tank.y)], ['tank'], { ai: 'garrison' })
    sim.alert('CMD', `Olive tank in ${sectorName(sim.sectorOf(BOOT_SPOTS.tank))}! Bullets bounce off it. Call in bazookas and send them at it!`, 'drill', true)
  },
  engineer(sim) { sim.alert('CMD', `Roadblock on the track in ${sectorName(sim.sectorOf(gateMid()))}. That's a job for engineers. Call them in and send them at the gate!`, 'drill', true) },
  nest(sim) {
    const sq = olive(sim, BOOT_SPOTS.nest, ['rifle', 'mg', 'rifle'], 'Olive nest')
    for (const u of sq.members) u.stillSince = sim.t - 60 // they've been sitting there a while: already dug in
    sim.ms.foe = sq; sim.cp = Math.max(sim.cp, 4)
    sim.alert('CMD', `MG nest in ${sectorName(sim.sectorOf(BOOT_SPOTS.nest[1]))}, dug in deep. Foxholes stop bullets, not fire. Napalm it!`, 'drill', true)
  },
  flare(sim) {
    const sq = olive(sim, BOOT_SPOTS.flare, ['rifle', 'rifle', 'rifle', 'rifle'], 'Olive patrol')
    sim.ms.foe = sq; sim.cp = Math.max(sim.cp, 3)
    const at = centroid(BOOT_SPOTS.flare), mine = khakiSquads(sim).sort((a, b) => Math.hypot(where(sim, a).x - at.x, where(sim, a).y - at.y) - Math.hypot(where(sim, b).x - at.x, where(sim, b).y - at.y))[0]
    if (!mine) return
    // the squad's flare asks for artillery on the patrol, and stays up until you answer it
    sim.request = { k: 'arty', x: at.x, y: at.y, from: where(sim, mine), sq: mine, why: 'pinned', t0: sim.t, until: sim.t + 9999 }
    sim.alert(mine.name, `Flare up! Olive patrol in ${sectorName(sim.sectorOf(at))}, we need artillery!`, 'request', true)
    sim.callout(at.x, at.y, 'FLARE', '#ff6a4a'); sim.emit({ e: 'sfx', kind: 'flare', x: at.x, y: at.y })
  },
  air(sim) {
    sim.ms.foe = olive(sim, BOOT_SPOTS.air, ['rifle', 'rifle', 'rifle', 'rifle', 'rifle', 'rifle'], 'Olive column')
    sim.cp = Math.max(sim.cp, 5); sim.ms.airAt = 0
    sim.alert('CMD', `Olive column lined up in ${sectorName(sim.sectorOf(BOOT_SPOTS.air[2]))}. Bomber's yours: drag along their line so every bomb counts!`, 'drill', true)
  },
  defend(sim) { sim.alert('CMD', 'Now hold ground. Pick a squad and Defend a sector. Men who sit still dig in: harder to kill, harder to pin.', 'drill', true) },
  fallback(sim) {
    sim.ms.saved0 = sim.stats.specialsSaved
    const sp = specialSquad(sim)
    sim.alert('CMD', sp ? `Last drill. Fall back sends a squad running home, and specials that make it back go back in reserve, ready to call again. Fall back ${sp.name}!` : 'Last drill. When a squad is in over its head, Fall back sends it running home. Try it!', 'drill', true)
  },
}

const DONE: Record<Exclude<BootStep, 'done'>, (sim: Sim) => boolean> = {
  attack: sim => wiped(sim, sim.ms.foe),
  rifles: sim => khakiSquads(sim).some(q => q.role === 'rifle' && q.calledAt > sim.ms.t0),
  tank: sim => wiped(sim, sim.ms.foe),
  engineer: sim => !!gateJob(sim)?.done,
  nest: sim => wiped(sim, sim.ms.foe),
  flare: sim => !sim.request,
  air(sim) {
    if (!sim.ms.airAt && sim.planes.some(p => p.kind === 'air')) sim.ms.airAt = sim.t
    return wiped(sim, sim.ms.foe) || (!!sim.ms.airAt && sim.t - sim.ms.airAt > 10)
  },
  defend: sim => khakiSquads(sim).some(q => q.order.goal === 'defend' && sim.squadDugIn(q)),
  // with a special on the field, the drill ends when it makes it home and back into reserve
  fallback: sim => sim.stats.specialsSaved > (sim.ms.saved0 ?? 0) || (!specialSquad(sim) && khakiSquads(sim).some(q => q.order.type === 'fallback')),
}
const AFTER: Partial<Record<BootStep, string>> = {
  attack: 'Sector clear. They hold it now. Attack hunts, then holds.',
  tank: 'Tank brewed up! Machine guns beat bazookas, bazookas beat tanks, tanks beat machine guns.',
  engineer: 'Gate open! Engineers also blow bridges, rig buildings, fix bridges and clear minefields.',
  nest: 'Burned out! Remember: fire, artillery and bombs ignore foxholes.',
  flare: 'On target! Squads in trouble pop flares. Two taps answers them.',
  air: 'Good run! Big booms cost command points. Kills, captures and waves earn them.',
  defend: 'Dug in. That squad will hold that sector and never leave it.',
}

/** Move the drill on: start the next step once the gap after the last one has passed. */
function advance(sim: Sim) {
  const ms = sim.ms
  if (ms.step === 'done') return
  if (ms.wait != null) {
    if (sim.t < ms.wait) return
    ms.wait = null
    const i = ms.step == null ? 0 : BOOT_STEPS.indexOf(ms.step) + 1
    if (i >= BOOT_STEPS.length) { ms.step = 'done'; ms.doneAt = sim.t; sim.radio('CMD', "That's boot camp, troops. You're ready for the real thing. Dismissed!"); sim.banner('Boot camp complete', 'The campaigns are waiting.'); return }
    ms.step = BOOT_STEPS[i]; ms.t0 = sim.t; ms.foe = null
    START[ms.step as Exclude<BootStep, 'done'>](sim)
    return
  }
  if (DONE[ms.step as Exclude<BootStep, 'done'>](sim)) {
    sim.emit({ e: 'radioDone', key: 'drill' })
    const line = AFTER[ms.step as BootStep]; if (line) sim.radio('CMD', line)
    ms.wait = sim.t + BOOT_GAP
  }
}

const gateMid = () => ({ x: BOOT_SPOTS.gate.x + BOOT_SPOTS.gate.w / 2, y: BOOT_SPOTS.gate.y + BOOT_SPOTS.gate.h / 2 })
const gateJob = (sim: Sim) => sim.jobs.find(j => j.k === 'gate')
const card = (sq?: Squad | null) => (sq ? `sq-${sq.num}` : undefined)
const alpha = (sim: Sim) => khakiSquads(sim).find(q => q.role === 'rifle') ?? null

export const bootcamp: MissionDef = {
  id: 'bootcamp', number: 0, name: 'Boot camp', sub: 'Learn the ropes', biome: 'Desert',
  pitch: 'A live-fire drill. Command walks you through every order, call-in and power, one at a time.',
  size: sandbox.size, mapSeed: sandbox.mapSeed,
  get sectors() { return M().sectors },
  get obstacles() { return [...M().obstacles, { k: 'gate' as const, ...BOOT_SPOTS.gate }] },
  get points() { return M().points.filter(p => p.base) },
  get anchors() { return M().anchors },
  terrain: sandbox.terrain,
  music: 'theme1', phoneCamera: { x: 600, y: 700 },
  powers: ['arty', 'napalm', 'air'],
  standardPowers: ['arty', 'napalm', 'air'],
  medals: { speed: [300, 600], carnage: [999, 999, 999], thrift: [0, 0, 0] },
  ribbons: [],
  briefing: {
    short: '<h2>Boot camp</h2><p>A short live-fire drill. Command talks you through it on the radio, one step at a time. The lit-up button or map spot is your next move.</p>',
    tip: 'You cannot lose boot camp. Take your time.',
    intro: '<h2>Boot camp</h2><p>A short live-fire drill. Command talks you through orders, call-ins, support powers and flares. Each step waits until you have done it.</p>',
    rules: ['Follow the radio. The glowing button or map ring shows where to press next.', 'You cannot lose here.'],
  },
  setup(sim) {
    sim.ms.step = null; sim.ms.wait = 1.5
    sim.radio('CMD', 'Listen up, troops. This is boot camp. Do what I say, when I say it.')
  },
  tick(sim) {
    // no surprise flares in boot camp: the only one is the drill's own
    if (sim.ms.step !== 'flare') (sim as any).lastReqAt = sim.t
    advance(sim)
  },
  checkEnd(sim) { return sim.ms.step === 'done' && sim.t - sim.ms.doneAt > 4 ? 'win' : null },
  hud(sim): Chip[] {
    const s = sim.ms.step as BootStep | null, i = s == null ? 0 : s === 'done' ? BOOT_STEPS.length : BOOT_STEPS.indexOf(s) + 1
    return [{ text: `Drill ${i} of ${BOOT_STEPS.length}`, short: `Drill ${i}/${BOOT_STEPS.length}`, own: s === 'done' ? 'khaki' : '' }]
  },
  endText() { return { title: 'Boot camp complete', text: "You know the drill. The campaigns are waiting." } },
  coach(sim, ui): Coach | null {
    const ms = sim.ms, s = ms.step as BootStep | null
    if (s == null || ms.wait != null || s === 'done') return null
    const foe = ms.foe as Squad | null, foeAt = foe && sim.aliveOf(foe).length ? where(sim, foe) : undefined
    const sel = ui.picked
    switch (s) {
      case 'attack': {
        const sec = sim.sectorOf(BOOT_SPOTS.attack[1]), name = sectorName(sec)
        if (ordered(sim, sec, 'attack')) return { text: `Rifles 1 is on its way. Clear ${name}.`, at: foeAt }
        if (!sel) return { text: '{Tap} Rifles 1 to pick it.', el: card(alpha(sim)) }
        return { text: `{Hold} sector ${name}, then Attack.`, at: sectorCenter(sim.grid, sec) }
      }
      case 'rifles': return { text: '{Tap} the rifle button for a fresh squad.', el: 'call-rifles' }
      case 'tank': {
        const baz = khakiSquads(sim).find(q => q.special === 'bazooka')
        if (!baz) return { text: '{Tap} Bazookas to call them in.', el: 'call-bazooka', at: foeAt }
        if (khakiSquads(sim).some(q => q.special === 'bazooka' && q.order.goal === 'attack' && sameSector(q.order.sector, sim.sectorOf(BOOT_SPOTS.tank)))) return { text: 'Bazookas going in. Kill that tank!', at: foeAt }
        if (sel !== baz) return { text: '{Tap} the bazooka card to pick it.', el: card(baz) }
        return { text: '{Hold} the tank, then Attack.', at: foeAt }
      }
      case 'engineer': {
        const eng = khakiSquads(sim).find(q => q.special === 'engineer'), job = gateJob(sim)
        if (!eng) return { text: '{Tap} Engineers to call them in.', el: 'call-engineer', at: gateMid() }
        if (job && job.work > 0) return { text: 'Engineers at work. Cover them!', at: gateMid() }
        if (sel !== eng) return { text: '{Tap} the engineer card to pick it.', el: card(eng) }
        return { text: '{Hold} the gate to send them to work.', at: gateMid() }
      }
      case 'nest':
        if (ui.armed === 'napalm') return { text: 'Press by the nest, drag the way the plane flies.', at: foeAt }
        return { text: '{Tap} Napalm, then aim at the nest.', el: 'sup-napalm', at: foeAt }
      case 'flare':
        if (ui.armed === 'arty') return { text: '{Tap} Artillery again to hit the flare.', el: 'sup-arty' }
        return { text: '{Tap} the flashing button twice.', el: 'sup-arty' }
      case 'air':
        if (ms.airAt) return { text: 'Bombs away!', at: foeAt }
        if (ui.armed === 'air') return { text: 'Press one end of the column, drag along it.', at: foeAt }
        return { text: '{Tap} Airstrike, then drag along the column.', el: 'sup-air', at: foeAt }
      case 'defend': {
        const def = khakiSquads(sim).find(q => q.order.goal === 'defend')
        if (def) return { text: `${def.name} digging in: ${Math.max(0, Math.ceil(STATS.digIn.time - (sim.t - Math.max(...sim.aliveOf(def).map(m => m.stillSince)))))} s.` }
        if (!sel) return { text: '{Tap} a squad to pick it.', el: card(alpha(sim)) }
        return { text: '{Hold} any sector, then Defend.' }
      }
      case 'fallback': {
        const sp = specialSquad(sim)
        if (sp?.order.type === 'fallback') return { text: `${sp.name} heading home. Back in reserve when they arrive.` }
        if (!sel) return { text: '{Tap} a squad to pick it.', el: card(sp ?? alpha(sim)) }
        return { text: '{Tap} ↩ Fall back to send it home.', el: 'fallBtn' }
      }
    }
  },
}
