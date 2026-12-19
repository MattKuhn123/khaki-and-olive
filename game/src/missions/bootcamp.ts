// Boot camp: the tutorial. A short live fight on the Sandbox ground where Command walks you
// through every mechanic, one drill at a time. Each drill waits until you've done it, and the
// mission's coach() tells the screen which button or map spot to light up meanwhile.
// It is its own entry above the campaigns (not in CAMPAIGNS), it can't be lost, and it has no medals.
// Everything you see or read (the ground, the drill order, each drill's olive, every radio line and
// hint) is data in MAPS.bootcamp (src/data/maps.ts), edited in the map lab. This file holds the rules:
// what each kind of drill sets up, when it's done, and which hint shows when.
import { MAPS, type BootDrill, type BootKind, type BootMap } from '../data/maps'
import { STATS } from '../data/stats'
import { LINES } from '../data/lines'
import type { Pt } from '../sim/geom'
import { centroid, type Sim } from '../sim/sim'
import { sameSector, sectorCenter, sectorName, type Sector } from '../sim/sectors'
import type { Squad } from '../sim/types'
import type { Chip, Coach, MissionDef } from './types'

/** Every kind of drill, in the game's own order. */
export const BOOT_STEPS: BootKind[] = ['controls', 'sweep', 'attack', 'rifles', 'post', 'tank', 'engineer', 'type', 'nest', 'flare', 'air', 'defend']
export type BootStep = BootKind | 'done'

/** Each kind of drill for the map lab: its name, when it's done, whether it brings olive, and the
 *  moments its hints (tips) show at, in the order they come. */
export const BOOT_KINDS: Record<BootKind, { name: string; done: string; olive: boolean; tips: Record<string, string> }> = {
  controls: { name: 'Move the map and pick', done: 'Done once the map has been moved and zoomed, and a squad picked and then unpicked.', olive: false, tips: { pan: 'Map not moved yet', zoom: 'Not zoomed yet', pick: 'Nothing picked yet', unpick: 'A squad picked, not unpicked yet' } },
  sweep: { name: 'Sweep to pick several', done: 'Done once a sweep has picked two or more squads and they are sent to one spot together.', olive: false, tips: { unpick: 'Something picked (a sweep starts with nobody picked)', sweep: 'Nothing picked yet', order: 'Several squads picked, no order yet' } },
  type: { name: 'Pick a whole type', done: 'Done once every rifle squad is picked with a double tap and they are sent to one spot together.', olive: false, tips: { pick: 'Rifle squads not picked together yet', order: 'Every rifle squad picked, no order yet' } },
  attack: { name: 'Send a squad in', done: 'Done when its olive are all dead.', olive: true, tips: { pick: 'Nothing picked yet', order: 'A squad picked, no order yet', going: 'Sent at the olive' } },
  rifles: { name: 'Fresh riflemen arrive', done: 'Done when a new rifle squad has arrived.', olive: false, tips: { call: 'While they are on their way' } },
  post: { name: 'Choose where they arrive', done: 'Done when fresh riflemen come in at the new post. Makes the first radio mast, well or flag on the map a second command post of yours.', olive: false, tips: { tap: 'Arrivals still go to the base', going: 'Post picked, squad on its way' } },
  tank: { name: 'Bazookas vs a tank', done: 'Done when its olive are all dead.', olive: true, tips: { call: 'Bazookas lost, more on the way', pick: 'Bazookas out, not picked', order: 'Bazookas picked, no order yet', going: 'Bazookas sent at it' } },
  engineer: { name: 'Engineers open a gate', done: 'Done when the first gate on the map is open. Needs a gate (+ Gate tool).', olive: false, tips: { call: 'Engineers lost, more on the way', pick: 'Engineers out, not picked', order: 'Engineers picked, no job yet', working: 'At work on the gate' } },
  nest: { name: 'Napalm a nest', done: 'Done when its olive are all dead.', olive: true, tips: { arm: 'Napalm not armed yet', aim: 'Napalm armed' } },
  flare: { name: 'Answer a flare', done: 'Done when the flare is answered. The squad nearest the olive fires it and says the order.', olive: true, tips: { arm: 'Artillery not armed yet', aim: 'Artillery armed' } },
  air: { name: 'Airstrike along a column', done: 'Done when its olive are all dead, or 10 s after the bomber comes.', olive: true, tips: { arm: 'Airstrike not armed yet', aim: 'Airstrike armed', gone: 'Bomber called' } },
  defend: { name: 'Hold a spot', done: 'Done when a squad reaches a spot you sent it to in this drill (an older circle does not count).', olive: false, tips: { pick: 'Nothing picked yet', order: 'A squad picked, no order yet', going: 'On its way ({squad})' } },
}

/** The screen tells the drills what the player just did: moved the map, zoomed, picked a squad, unpicked it
 *  (the controls drill), swept two or more squads (the sweep drill), picked a whole type with a double tap (the type drill).
 *  Counted only while the drill that wants it runs; an unpick counts only after a pick. */
export type BootSaw = 'pan' | 'zoom' | 'pick' | 'unpick' | 'sweep' | 'type'
const SAW_BY: Partial<Record<BootKind, BootSaw[]>> = { controls: ['pan', 'zoom', 'pick', 'unpick'], sweep: ['sweep'], type: ['type'] }
export function bootSaw(sim: Sim, k: BootSaw) {
  if (sim.ms.wait != null || !SAW_BY[sim.ms.step as BootKind]?.includes(k)) return
  const did = (sim.ms.did ??= {}) as Partial<Record<BootSaw, boolean>>
  if (k === 'unpick' && !did.pick) return
  did[k] = true
}
const CONTROLS: BootSaw[] = ['pan', 'zoom', 'pick', 'unpick']

/** "Play from this drill" in the map lab: the game starts at this drill (0 = the first). */
export const bootFrom = { drill: 0 }

const khakiSquads = (sim: Sim) => sim.squads.filter(q => q.side === 'khaki' && q.role !== 'convoy' && sim.aliveOf(q).length)
const wiped = (sim: Sim, sq?: Squad) => !sq || !sim.aliveOf(sq).length
const where = (sim: Sim, sq: Squad): Pt => { const al = sim.aliveOf(sq); return al.length ? centroid(al) : sq.home }
/** A squad's spot order as a key ('' for none), to tell a fresh order from one it already had. */
const spotKey = (q: Squad) => { const p = q.order.sector?.spot; return p ? `${p.x},${p.y},${p.r}` : '' }
/** Squads whose spot order was given since this drill began (the circle Rifles 1 holds from the first drill doesn't count). */
const freshSpots = (sim: Sim) => khakiSquads(sim).filter(q => spotKey(q) && spotKey(q) !== (sim.ms.spots0?.[q.num] ?? ''))
/** Has a squad been sent at p: a fresh spot order whose circle reaches it, or a sector order on its sector (scripts, bots)? */
const sentAt = (sim: Sim, p: Pt, s: Sector | null, only?: (q: Squad) => boolean) => khakiSquads(sim).some(q => (!only || only(q)) && (
  freshSpots(sim).includes(q) ? Math.hypot(q.order.sector!.spot!.x - p.x, q.order.sector!.spot!.y - p.y) <= q.order.sector!.spot!.r + 60
    : !q.order.sector?.spot && !!s && sameSector(q.order.sector, s) && q.order.goal === 'attack'))
/** Two or more squads sent to one spot together since this drill began (a group order), maybe only squads `only` lets through. */
const sentTogether = (sim: Sim, only?: (q: Squad) => boolean) => {
  const n: Record<string, number> = {}
  for (const q of freshSpots(sim)) if (!only || only(q)) n[spotKey(q)] = (n[spotKey(q)] ?? 0) + 1
  return Object.values(n).some(c => c >= 2)
}
const isRifle = (q: Squad) => q.role === 'rifle'
/** A living special squad (the bazookas from the tank drill, say), if any. */
/** The middle of a drill's olive. */
const spot = (d: BootDrill): Pt => centroid(d.men.length ? d.men : [{ x: 0, y: 0 }])
/** The post the 'Choose where they arrive' drill hands you (once it has started). */
const drillPost = (sim: Sim) => sim.points.find(p => p.id === 'drillpost')
/** Its landmark on the map: the first radio mast, well or flag (not a flak gun). */
const LANDMARK_NAMES: Record<string, string> = { mast: 'Radio Mast', well: 'Well', flag: 'Flag' }
const gateJob = (sim: Sim) => sim.jobs.find(j => j.k === 'gate')
/** Fill in a line's {sector}, {squad} and {secs}. */
const fill = (s: string, v: { sector?: string; squad?: string; secs?: number }) =>
  s.replace(/\{sector\}/g, v.sector ?? '').replace(/\{squad\}/g, v.squad ?? '').replace(/\{secs\}/g, String(v.secs ?? ''))

/** Put a drill's olive on the map (the lab calls this too, to show them where they'll stand). */
export function placeDrillOlive(sim: Sim, d: BootDrill): Squad | null {
  if (!BOOT_KINDS[d.k]?.olive || !d.men.length) return null
  const sq = sim.makeSquad('olive', 'olive', d.name || 'Olive', 'X', d.men.map(p => sim.world.openPoint(p.x, p.y)), d.men.map(m => m.k), { ai: 'garrison' })
  return sq
}

/** Boot camp's rules, played on a plan. The game plays them on MAPS.bootcamp, which the map lab
 *  edits; the rulebook tests play them on a frozen copy (test/test-range.ts), so changing a drill
 *  in the lab never breaks a rule. */
export function bootcampOn(M: () => BootMap): MissionDef {
  /** The drill running now. */
  const drill = (sim: Sim): BootDrill | undefined => M().drills[sim.ms.di]
  /** The gate the engineer drill opens: the first one on the map. */
  const gate = () => M().obstacles.find(o => o.k === 'gate') as { x: number; y: number; w: number; h: number } | undefined
  const gateMid = (): Pt => { const g = gate(); return g ? { x: g.x + g.w / 2, y: g.y + g.h / 2 } : { x: 0, y: 0 } }

  // reinforcements are held in boot camp: each drill that needs a squad sends it in itself
  const send = (sim: Sim, id: 'rifles' | 'bazooka' | 'engineer') => { if (id === 'rifles') { sim.rifles.readyAt = 0; sim.callRifles() } else if (sim.specials[id]) { sim.specials[id].readyAt = 0; sim.callSpecial(id) } }
  /** The squad a drill needs on the field (the tank drill's bazookas, the engineer drill's crew). */
  const needs = (k: BootKind) => (({ tank: 'bazooka', engineer: 'engineer' }) as Partial<Record<BootKind, 'bazooka' | 'engineer'>>)[k]

  function start(sim: Sim, d: BootDrill) {
    const ms = sim.ms
    ms.did = {}
    ms.spots0 = Object.fromEntries(khakiSquads(sim).map(q => [q.num, spotKey(q)]))
    ms.foe = placeDrillOlive(sim, d)
    // at least what the drill's power costs, so tuning a power's price can't leave a drill stuck
    const power = ({ nest: 'napalm', flare: 'arty', air: 'air' } as const)[d.k as 'nest' | 'flare' | 'air']
    sim.cp = Math.max(sim.cp, d.cp ?? 0, power ? STATS.powers[power].cost : 0)
    const sector = d.k === 'engineer' ? sectorName(sim.sectorOf(gateMid())) : d.men.length ? sectorName(sim.sectorOf(spot(d))) : ''
    if (d.k === 'flare') {
      const at = spot(d), mine = khakiSquads(sim).sort((a, b) => Math.hypot(where(sim, a).x - at.x, where(sim, a).y - at.y) - Math.hypot(where(sim, b).x - at.x, where(sim, b).y - at.y))[0]
      if (!mine) return
      // the squad's flare asks for artillery on the olive, and stays up until you answer it
      sim.request = { k: 'arty', x: at.x, y: at.y, from: where(sim, mine), sq: mine, why: 'pinned', t0: sim.t, until: sim.t + 9999 }
      sim.alert(mine.name, fill(d.say, { sector, squad: mine.name }), 'request', true)
      sim.callout(at.x, at.y, LINES.callouts.flare, '#ff6a4a'); sim.emit({ e: 'sfx', kind: 'flare', x: at.x, y: at.y })
      return
    }
    if (d.k === 'rifles') send(sim, 'rifles')
    // picking several needs several on the field: the sweep wants any two squads, the type drill two rifle squads
    if ((d.k === 'sweep' && khakiSquads(sim).length < 2) || (d.k === 'type' && khakiSquads(sim).filter(isRifle).length < 2)) send(sim, 'rifles')
    if (d.k === 'post') {
      const lm = M().obstacles.find(o => o.k === 'post' && !!LANDMARK_NAMES[(o as { post?: string }).post ?? '']) as { post: string; x: number; y: number } | undefined
      if (lm && !drillPost(sim)) sim.points.push({ id: 'drillpost', name: LANDMARK_NAMES[lm.post], x: lm.x, y: lm.y + 32, r: 75, owner: 'khaki', base: false, prog: 100, k: 0, o: 0 } as Sim['points'][number])
      // arrivals go to the trucks until you pick the new post
      const base = sim.points.find(p => p.base); if (base) sim.arrivePost = base.id
    }
    const need = needs(d.k); if (need) send(sim, need)
    if (d.k === 'air') ms.airAt = 0
    sim.alert('CMD', fill(d.say, { sector }), 'drill', true)
  }

  const DONE: Record<BootKind, (sim: Sim) => boolean> = {
    controls: sim => CONTROLS.every(k => sim.ms.did?.[k]),
    sweep: sim => !!sim.ms.did?.sweep && sentTogether(sim),
    type: sim => !!sim.ms.did?.type && sentTogether(sim, isRifle),
    attack: sim => wiped(sim, sim.ms.foe),
    rifles: sim => khakiSquads(sim).some(q => q.role === 'rifle' && q.calledAt >= sim.ms.t0),
    // a rifle squad sent since the drill began, standing at the post you picked
    post: sim => { const pt = drillPost(sim); return !pt || !!sim.ms.postSq && sim.aliveOf(sim.ms.postSq).length > 0 },
    tank: sim => wiped(sim, sim.ms.foe),
    engineer: sim => !gateJob(sim) || !!gateJob(sim)?.done,
    nest: sim => wiped(sim, sim.ms.foe),
    flare: sim => !sim.request,
    air(sim) {
      if (!sim.ms.airAt && sim.planes.some(p => p.kind === 'air')) sim.ms.airAt = sim.t
      return wiped(sim, sim.ms.foe) || (!!sim.ms.airAt && sim.t - sim.ms.airAt > 10)
    },
    defend: sim => freshSpots(sim).some(q => q.arrived),
  }

  /** Move the drill on: start the next one once the gap after the last has passed. */
  function advance(sim: Sim) {
    const ms = sim.ms, D = M().drills
    if (ms.step === 'done') return
    if (ms.wait != null) {
      if (sim.t < ms.wait) return
      ms.wait = null
      const i = ms.step == null ? Math.min(bootFrom.drill, D.length) : ms.di + 1
      if (i >= D.length) { ms.step = 'done'; ms.doneAt = sim.t; sim.radio('CMD', M().bye, { kind: 'good' }); sim.banner(M().banner[0], M().banner[1]); return }
      ms.di = i; ms.step = D[i].k; ms.t0 = sim.t; ms.foe = null; ms.postSq = undefined
      start(sim, D[i])
      return
    }
    const d = drill(sim)
    // the squad the drill needs got killed (bazookas lost to the tank, say): send another so the drill can't get stuck
    const need = d && needs(d.k)
    if (need && !khakiSquads(sim).some(q => q.special === need) && sim.t - (ms.sentAt ?? -99) > 4) { ms.sentAt = sim.t; send(sim, need) }
    // the post drill: once you've picked the new post, fresh riflemen are sent there
    if (d?.k === 'post' && !ms.postSq && sim.arrivePost === drillPost(sim)?.id && sim.t - (ms.sentAt ?? -99) > 4) {
      ms.sentAt = sim.t; sim.rifles.readyAt = 0; ms.postSq = sim.callRifles() ?? undefined
    }
    if (d && DONE[d.k](sim)) {
      sim.emit({ e: 'radioDone', key: 'drill' })
      if (d.after) sim.radio('CMD', d.after)
      ms.wait = sim.t + M().gap
    }
  }

  const card = (sq?: Squad | null) => (sq ? `sq-${sq.num}` : undefined)
  const alpha = (sim: Sim) => khakiSquads(sim).find(q => q.role === 'rifle') ?? null
  const para = (s: string) => s.split(/\n\s*\n/).map(p => `<p>${p.trim()}</p>`).join('')

  const def: MissionDef = {
    id: 'bootcamp', number: 0, name: 'Boot camp', get sub() { return M().sub }, biome: 'Desert',
    size: { w: 1500, h: 950 }, mapSeed: 1977,
    get sectors() { return M().sectors },
    get obstacles() { return M().obstacles },
    get points() { return M().points },
    get anchors() { return M().anchors },
    terrain: {
      // the Sandbox ground as it was when boot camp copied it: the dry wadi and the dirt tracks
      biome: 'desert', seed: 42,
      wadis: [[{ x: 120, y: 690 }, { x: 420, y: 590 }, { x: 700, y: 450 }, { x: 1060, y: 170 }]],
      tracks: [
        { pts: [{ x: 580, y: 960 }, { x: 640, y: 760 }, { x: 980, y: 700 }, { x: 1120, y: 600 }], w: 16, ruts: true },
        { pts: [{ x: 1122, y: 380 }, { x: 1120, y: 250 }, { x: 1150, y: 120 }, { x: 1150, y: -10 }], w: 16 },
        { pts: [{ x: 1290, y: -10 }, { x: 1290, y: 120 }, { x: 1250, y: 300 }, { x: 1190, y: 440 }], w: 16 },
        { pts: [{ x: 366, y: 312 }, { x: 380, y: 450 }, { x: 480, y: 620 }, { x: 650, y: 780 }], w: 9 },
      ],
      get tape() { return { ...M().tape, label: 'KHAKI TRUCKS · COMMAND POST' } },
    },
    music: 'theme3', phoneCamera: { x: 600, y: 700 },
    get powers() { return M().powers },
    get standardPowers() { return M().standardPowers },
    get specials() { return M().specials },
    roster: [{ id: 'rifles', start: true }, { id: 'rifles', start: true }, { id: 'rifles' }, { id: 'rifles' }, { id: 'bazooka' }, { id: 'engineer' }],
    reserves: 99,
    noAuto: true,
    get medals() { return M().medals },
    ribbons: [],
    briefing: {
      get short() { return '<h2>Boot camp</h2>' + para(M().briefing.short) },
      get tip() { return M().briefing.tip },
      get intro() { return '<h2>Boot camp</h2>' + para(M().briefing.intro) },
      get rules() { return M().briefing.rules },
    },
    setup(sim) {
      sim.ms.step = null; sim.ms.di = -1; sim.ms.wait = M().first
      sim.radio('CMD', M().hello)
    },
    tick(sim) {
      // no surprise flares in boot camp: the only one is the drill's own
      if (sim.ms.step !== 'flare') (sim as any).lastReqAt = sim.t
      advance(sim)
    },
    checkEnd(sim) { return sim.ms.step === 'done' && sim.t - sim.ms.doneAt > 4 ? 'win' : null },
    hud(sim): Chip[] {
      const n = M().drills.length, s = sim.ms.step as BootStep | null, i = s == null ? 0 : s === 'done' ? n : sim.ms.di + 1
      return [{ text: `Drill ${i} of ${n}`, short: `Drill ${i}/${n}`, own: s === 'done' ? 'khaki' : '' }]
    },
    endText() { return { title: M().end[0], text: M().end[1] } },
    coach(sim, ui): Coach | null {
      const ms = sim.ms, d = drill(sim)
      if (ms.step == null || ms.wait != null || ms.step === 'done' || !d) return null
      const T = d.tips, foe = ms.foe as Squad | null, foeAt = foe && sim.aliveOf(foe).length ? where(sim, foe) : undefined
      const sel = ui.picked, here = d.men.length ? sim.sectorOf(spot(d)) : null, sector = here ? sectorName(here) : ''
      const tip = (key: string, v: { squad?: string; secs?: number } = {}) => fill(T[key] ?? '', { sector, ...v })
      switch (d.k) {
        case 'controls': {
          const next = CONTROLS.find(k => !ms.did?.[k]) ?? 'unpick'
          if (next === 'zoom') return { text: tip('zoom'), el: 'zin' }
          if (next === 'pick') return { text: tip('pick'), el: card(alpha(sim)) }
          return { text: tip(next) }
        }
        case 'sweep': {
          if (ms.did?.sweep && (ui.many ?? 0) >= 2) return { text: tip('order') }
          if (sel || (ui.many ?? 0) >= 2) return { text: tip('unpick') }
          // ring the ground between the first two squads: a sweep from there catches both
          const two = khakiSquads(sim).slice(0, 2).map(q => where(sim, q))
          return { text: tip('sweep'), at: two.length === 2 ? { x: (two[0].x + two[1].x) / 2, y: (two[0].y + two[1].y) / 2 } : undefined }
        }
        case 'type': {
          if (ms.did?.type && (ui.many ?? 0) >= 2) return { text: tip('order') }
          return { text: tip('pick'), el: card(alpha(sim)) }
        }
        case 'attack': {
          if (sentAt(sim, foeAt ?? spot(d), here)) return { text: tip('going'), at: foeAt }
          if (!sel) return { text: tip('pick'), el: card(alpha(sim)) }
          return { text: tip('order'), at: here ? sectorCenter(sim.grid, here) : foeAt }
        }
        case 'rifles': return { text: tip('call'), }
        case 'post': {
          const pt = drillPost(sim), at = pt ? { x: pt.x, y: pt.y - pt.r } : undefined
          if (pt && sim.arrivePost === pt.id) return { text: tip('going'), at: { x: pt.x, y: pt.y } }
          return { text: tip('tap'), at, tag: pt?.id }
        }
        case 'tank': {
          const baz = khakiSquads(sim).find(q => q.special === 'bazooka')
          if (!baz) return { text: tip('call'), at: foeAt }
          if (sentAt(sim, foeAt ?? spot(d), here, q => q.special === 'bazooka')) return { text: tip('going'), at: foeAt }
          if (sel !== baz) return { text: tip('pick'), el: card(baz) }
          return { text: tip('order'), at: foeAt }
        }
        case 'engineer': {
          const eng = khakiSquads(sim).find(q => q.special === 'engineer'), job = gateJob(sim), sector = sectorName(sim.sectorOf(gateMid()))
          const t = (key: string) => fill(T[key] ?? '', { sector })
          if (!eng) return { text: t('call'), at: gateMid() }
          if (job && job.work > 0) return { text: t('working'), at: gateMid() }
          if (sel !== eng) return { text: t('pick'), el: card(eng) }
          return { text: t('order'), at: gateMid() }
        }
        case 'nest':
          if (ui.armed === 'napalm') return { text: tip('aim'), at: foeAt }
          return { text: tip('arm'), el: 'sup-napalm', at: foeAt }
        case 'flare':
          if (ui.armed === 'arty') return { text: tip('aim'), el: 'sup-arty' }
          return { text: tip('arm'), el: 'sup-arty' }
        case 'air':
          if (ms.airAt) return { text: tip('gone'), at: foeAt }
          if (ui.armed === 'air') return { text: tip('aim'), at: foeAt }
          return { text: tip('arm'), el: 'sup-air', at: foeAt }
        case 'defend': {
          const def = freshSpots(sim)[0]
          if (def) return { text: tip('going', { squad: def.name }) }
          if (!sel) return { text: tip('pick'), el: card(alpha(sim)) }
          return { text: tip('order') }
        }
      }
      return null
    },
  }
  return def
}

/** Boot camp as the game plays it, on its plan in src/data/maps.ts. */
export const bootcamp: MissionDef = bootcampOn(() => MAPS.bootcamp)

/** Drills a saved lab copy of boot camp may still hold from before a drill was cut (Fall back): they are dropped. */
export function dropCutDrills(m: { drills: { k: string }[] }) { m.drills = m.drills.filter(d => d.k in BOOT_KINDS) as typeof m.drills }
