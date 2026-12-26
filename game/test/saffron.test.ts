// Saffron & Violet: swords, pikes, charges, arrows and its own powers, played by its own stats; and its parts fit together.
// The numbers themselves are free to change in the labs: these say how the fighting works, not how hard anyone hits.
import { describe, expect, it, vi } from 'vitest'
import type { UnitKind } from '../src/data/stats'
import type { Unit } from '../src/sim/types'
import { arena, place, run } from './helpers'
import { MAPS as OPEN } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { Sim } from '../src/sim/sim'

vi.hoisted(() => { Object.assign(globalThis, { window: globalThis }) })
vi.mock('../src/data/stats', () => import('../src/packs/saffron/stats'))
vi.mock('../src/data/power-styles', () => import('../src/packs/saffron/power-styles'))

import { STATS } from '../src/data/stats'
import { BRIEFINGS, CAMPAIGNS } from '../src/packs/saffron/briefings'
import { ENDING } from '../src/packs/saffron/ending'
import { MAPS } from '../src/packs/saffron/maps'
import { LINES_CHANGES, UI_CHANGES } from '../src/packs/saffron/pack-words'
import { POWERS } from '../src/packs/saffron/powers'
import { PROPS } from '../src/packs/saffron/props'
import { CINEMATICS } from '../src/packs/saffron/cinematics'
import { FILM_SCENES } from '../src/packs/saffron/film-scenes'
import { LOSS_ACTS } from '../src/packs/saffron/loss-acts'
import { LOSS } from '../src/packs/saffron/loss'
import { greatTick, greatView } from '../src/missions/great'
import { STINGS, THEMES } from '../src/packs/saffron/songs'
import { SOUNDS } from '../src/packs/saffron/sounds'
import { TITLE } from '../src/packs/saffron/title'

const many = (k: UnitKind, n: number) => Array<UnitKind>(n).fill(k)
const alive = (l: Unit[]) => l.filter(u => u.alive).length
/** Even-cost squads fight in the open (a squad of three knights costs what eight archers or pikemen do): the share a wins. */
const MEN: Partial<Record<UnitKind, number>> = { mg: 8, bazooka: 8, tank: 3 }
function wins(a: UnitKind, b: UnitKind, seeds = 12) {
  let won = 0
  for (let seed = 1; seed <= seeds; seed++) {
    const s = arena({ seed }), k = place(s, 'khaki', many(a, MEN[a]!), 380, 430), o = place(s, 'olive', many(b, MEN[b]!), 380, 180)
    s.issue(k, 'attack', 430, 190); run(s, 200); if (alive(k.members) > 0 && alive(o.members) === 0) won++
  }
  return won / seeds
}

describe('Regiments', () => {
  it('a squad drawn on the map fields STATS.regiment men for each one listed, and engines stay single', () => {
    const s = arena(), at = many('rifle', 6).map((_, i) => ({ x: 400 + i * 20, y: 300 })), m = s.muster(at, many('rifle', 6))
    expect(m.kinds).toHaveLength(Math.round(6 * STATS.regiment)); expect(m.spots).toHaveLength(m.kinds.length); expect(new Set(m.kinds)).toEqual(new Set(['rifle']))
    expect(s.muster([at[0]], ['ram']).kinds).toEqual(['ram'])
  })
  it('swordsmen sent into archers by mistake live long enough for knights from across the field to save them (Matt 2026-12-25)', () => {
    let saved = 0, late = 0
    for (let seed = 1; seed <= 5; seed++) {
      const s = arena({ seed }), block = (x: number, y: number, n: number) => s.formation(x, y, n, 1, 0, 22), R = STATS.riflemen.squadSize, men = (k: string) => STATS.specials[k].men as UnitKind[]
      const swords = s.makeSquad('khaki', 'special', 'S', 'S', block(560, 300, R), many('rifle', R)), knights = s.makeSquad('khaki', 'special', 'K', 'K', block(80, 520, men('tank').length), men('tank'))
      for (const y of [220, 380]) s.makeSquad('olive', 'olive', 'A', 'A', block(820, y, men('mg').length), men('mg'), { ai: 'garrison' })
      s.issue(swords, 'attack', 820, 300); let hit = 0
      while (!hit && s.t < 30) { s.tick(); if (swords.members.some(u => u.hp < u.maxHp)) hit = s.t }
      run(s, 8); s.issue(knights, 'attack', 820, 300) // the player sees it, and sends them
      while (s.t < 60 && !s.units.some(e => e.side === 'olive' && e.alive && knights.members.some(k => Math.hypot(e.x - k.x, e.y - k.y) < 32))) s.tick()
      if (alive(swords.members) < R / 3) late++
      run(s, 60); if (alive(swords.members) > 0) saved++
    }
    expect(late).toBeLessThanOrEqual(1); expect(saved).toBeGreaterThanOrEqual(4)
  })
})

describe('Siege', () => {
  it('sappers cut a timber bridge: it falls with everyone on it, and without a blast', () => {
    const was = OPEN.custom, P = (a: number[][]) => a.map(([x, y]) => ({ x, y }))
    OPEN.custom = [{ id: 'c-cut', name: 'Cut', sub: '', biome: 'desert', size: { w: 900, h: 600 }, sectors: { xs: [450], ys: [300] }, lines: [{ k: 'river', w: 40, pts: P([[-20, 300], [450, 300], [920, 300]]) }], areas: [], obstacles: [], garrisons: [],
      crossings: [{ k: 'bridge', x: 450, y: 300, r: 36, blow: true }], points: [{ id: 'start', name: 'Start', x: 450, y: 540, r: 50, owner: 'khaki', base: true }], entries: [{ x: 450, y: 15 }],
      anchors: { rally: { x: 450, y: 560 }, rifles1: { x: 400, y: 550 }, rifles2: { x: 500, y: 550 } }, tape: { x: 350, y: 500, w: 200, h: 90 }, goal: { type: 'survive', survive: 9999, road: 0, trucks: 3, need: 2, targets: [] },
      briefing: { intro: '', tip: '' }, medals: { speed: [6, 8], carnage: [3, 2, 1], thrift: [1, 3, 5] }, powers: ['arty'], standardPowers: ['arty'] }]
    try {
      const s = new Sim(customMission('c-cut'), { seed: 3, noRifles: true, powers: ['arty'] }), job = s.jobs[0], blast = vi.spyOn(s, 'explode')
      const foes = place(s, 'olive', ['rifle', 'rifle'], 440, 300), sq = place(s, 'khaki', ['sapper', 'sapper'], 440, 400); foes.ai = null; sq.members.forEach(m => (m.hp = m.maxHp = 1e9))
      s.orderJob(sq, job); for (let i = 0; i < 60 * 60 && !job.done; i++) s.tick()
      expect(job.done).toBe(true); expect(alive(foes.members)).toBe(0); expect(s.world.pointBlocked(450, 300)).toBe(true); expect(blast).not.toHaveBeenCalled()
    } finally { OPEN.custom = was }
  })
  it('a catapult left all alone, with nobody more to call, has lost the battle', () => {
    const lost = (k: UnitKind) => { const s = arena({ reserves: 0, roster: [{ id: 'catapult' }], auto: true }); s.reserves = 0; s.allIn.left = 0; place(s, 'khaki', [k], 450, 400); run(s, 5); return s.over?.result }
    expect(lost('rifle')).toBeUndefined(); expect(lost('catapult')).toBe('lose')
  })
})

describe('Hand weapons', () => {
  it('men trading blows stand their ground: nobody slides or gets shoved about', () => {
    const s = arena({ seed: 3 }), k = place(s, 'khaki', many('rifle', 6), 430, 330), o = place(s, 'olive', many('rifle', 6), 430, 260), was = new Map<Unit, { x: number; y: number }>()
    s.issue(k, 'attack', 430, 260); let steady = 0, slid = 0
    for (let i = 0; i < 60 * 12; i++) {
      s.tick()
      for (const u of [...k.members, ...o.members]) {
        const p = was.get(u); if (u.alive && u.planted) { if (p) { if (Math.hypot(u.x - p.x, u.y - p.y) > 0.15) slid++; else steady++ } was.set(u, { x: u.x, y: u.y }) } else was.delete(u)
      }
    }
    expect(steady).toBeGreaterThan(300); expect(slid / (slid + steady)).toBeLessThan(0.05)
  })
  it('a mistake can be called off: men ordered well away from a fight turn round and go', () => {
    const s = arena({ seed: 2 }), k = place(s, 'khaki', many('tank', 7), 560, 300), o = place(s, 'olive', many('bazooka', 12), 640, 300, 16)
    s.spotOrder(k, 740, 300, 60, 0); while (!k.members.some(u => u.hp < u.maxHp) && s.t < 30) s.tick()
    run(s, 4); s.spotOrder(k, 80, 300, 60, 0); run(s, 25)
    const up = k.members.filter(u => u.alive); expect(o.members.length).toBe(12); expect(up.length).toBeGreaterThanOrEqual(5)
    expect(Math.max(...up.map(u => u.x))).toBeLessThan(300)
  })
  it('archers called back stop shooting and go', () => {
    const s = arena({ seed: 4 }), k = place(s, 'khaki', many('mg', 6), 640, 300), o = place(s, 'olive', many('bazooka', 6), 800, 300, 16)
    for (const u of [...k.members, ...o.members]) u.hp = u.maxHp = 1e6
    s.spotOrder(k, 640, 300, 60, 0); while (!k.members.some(u => u.lastFired > 0) && s.t < 20) s.tick()
    s.spotOrder(k, 100, 300, 60, 0); const x = k.members.map(u => u.x); run(s, 5)
    k.members.forEach((u, i) => expect(x[i] - u.x).toBeGreaterThan(60))
  })
  it('a swordsman has to come within arm\'s length before he can strike', () => {
    const s = arena(), k = place(s, 'khaki', ['rifle'], 450, 400).members[0], o = place(s, 'olive', ['rifle'], 450, 330).members[0]
    let first = 0
    while (!first && s.t < 20) { const hp = k.hp + o.hp; s.tick(); if (k.hp + o.hp < hp) first = Math.hypot(k.x - o.x, k.y - o.y) }
    expect(first).toBeGreaterThan(0); expect(first).toBeLessThan(STATS.weapons.sword.range + 12)
  })
  it('the enemy never stands and stares at a man he can see', () => {
    const s = arena(), k = place(s, 'khaki', ['rifle'], 450, 400).members[0], o = place(s, 'olive', ['bazooka'], 450, 280).members[0]
    run(s, 120); expect(k.alive && o.alive).toBe(false)
  })
  it('men fighting spread out instead of standing on one spot', () => {
    const s = arena(), k = place(s, 'khaki', many('rifle', 6), 420, 420, 4), o = place(s, 'olive', many('rifle', 6), 420, 360, 4)
    run(s, 3); const up = [...k.members, ...o.members].filter(u => u.alive)
    for (const a of up) for (const b of up) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(6)
  })
  it('a knight hits far harder at the end of a gallop, but not a man with a pike', () => {
    // how much one knight's first blow takes off a man who doesn't fight back
    const first = (from: number, foe: UnitKind) => {
      let sum = 0
      for (let seed = 1; seed <= 8; seed++) {
        const s = arena({ seed }), k = place(s, 'khaki', ['tank'], 450, 200 + from).members[0], o = place(s, 'olive', [foe], 450, 200).members[0]
        o.hp = o.maxHp = 9999; o.stay = true; s.issue(k.squad, 'attack', 450, 200)
        while (o.hp === o.maxHp && s.t < 30) s.tick()
        sum += o.maxHp - o.hp
      }
      return sum / 8
    }
    expect(first(250, 'rifle')).toBeGreaterThan(first(24, 'rifle') * 1.5)
    expect(first(250, 'bazooka')).toBeLessThan(first(24, 'bazooka') * 1.4)
  })
})

describe('Arrows', () => {
  it('a fire-pot sets the ground alight under a crowd, and never burns the side that threw it', () => {
    const s = arena({ seed: 3 }), pots = place(s, 'khaki', Array(4).fill('firepot'), 300, 420), foe = place(s, 'olive', Array(8).fill('rifle'), 300, 310); let lit = 0, burnt = 0
    while (!lit && s.t < 20) { s.tick(); lit = s.fires.filter(f => f.pot?.by.side === 'khaki').length }
    expect(lit).toBeGreaterThan(0); const f = s.fires.find(v => v.pot)!, own = place(s, 'khaki', ['rifle'], f.x, f.y).members[0], hp = foe.members.map(m => m.hp)
    for (const m of foe.members) { m.x = f.x; m.y = f.y; m.cool = 99 } for (let i = 0; i < 40; i++) { own.x = f.x; own.y = f.y; for (const m of foe.members) m.cool = 99; s.tick() }
    burnt = foe.members.filter((m, i) => m.hp < hp[i]).length; expect(burnt).toBeGreaterThan(3); expect(own.hp).toBe(own.maxHp); expect(pots.members.length).toBe(4)
  })
  it('an arrow flies: it is loosed first and lands a moment later', () => {
    const s = arena(), k = place(s, 'khaki', ['mg'], 450, 420).members[0]; const o = place(s, 'olive', ['rifle'], 450, 260).members[0]; o.stay = true
    while (!s.arrows.length && s.t < 10) s.tick()
    expect(s.arrows.length).toBe(1); expect(s.arrows[0].land).toBeGreaterThan(s.t + 0.2); expect(o.hp).toBe(o.maxHp); expect(k.alive).toBe(true)
    run(s, 12); expect(o.hp).toBeLessThan(o.maxHp)
  })
})

describe('The triangle', () => {
  it('archers beat pikemen, pikemen beat knights, knights beat archers', () => {
    expect(wins('mg', 'bazooka')).toBeGreaterThan(0.6)
    expect(wins('bazooka', 'tank')).toBeGreaterThan(0.75)
    expect(wins('tank', 'mg')).toBeGreaterThan(0.75)
  })
})

describe('Its powers', () => {
  const hit = (k: 'arty' | 'air' | 'napalm', secs: number) => {
    const s = arena(); s.cp = 99; const o = place(s, 'olive', many('rifle', 6), 400, 300, 12); for (const m of o.members) m.stay = true
    const hp = () => o.members.reduce((a, m) => a + Math.max(0, m.hp), 0), was = hp()
    s.callPower(k, { x: 430, y: 300 }, { x: 520, y: 300 }); const early = hp(); run(s, secs); return { was, early, now: hp(), planes: s.planes.length }
  }
  it('arrows, stones and pitch come down on the enemy a moment after the call, with no plane', () => {
    for (const k of ['arty', 'air', 'napalm'] as const) { const r = hit(k, 14); expect(r.early, k).toBe(r.was); expect(r.now, k).toBeLessThan(r.was); expect(r.planes, k).toBe(0) }
  })
  it('the supply wagon heals the men it reaches', () => {
    const s = arena(); s.cp = 99; const m = place(s, 'khaki', ['rifle'], 450, 300).members[0]; m.hp = 10; run(s, 60)
    s.callPower('supply', { x: 450, y: 300 }); run(s, 20); expect(m.hp).toBe(m.maxHp)
  })
})

describe('The great engine', () => {
  const G = { x: 820, y: 80, firstAt: 1, gap: 30, warn: 6, r: 90, dmg: 70, roll: 260, wall: 420, until: 'throne', near: 100 }
  const field = (o: Parameters<typeof arena>[0] = {}) => { const s = arena(o), go = (secs: number) => { for (let i = 0; i < secs * 60; i++) { s.tick(); greatTick(s, G, 1 / 60) } }; return { s, go } }
  it('marks the thickest crowd first, and whoever leaves the mark in time is not touched', () => {
    const { s, go } = field(), men = place(s, 'khaki', many('rifle', 8), 380, 300, 12), lone = place(s, 'khaki', ['rifle'], 120, 520); go(2)
    const mark = greatView(s, G).mark!; expect(Math.hypot(mark.x - 420, mark.y - 300)).toBeLessThan(80)
    const far = men.members.slice(0, 4), stay = men.members.slice(4); far.forEach((u, i) => { u.x = 700 + i * 14; u.y = 520 }); go(6)
    expect(far.every(u => u.hp === u.maxHp)).toBe(true); expect(lone.members[0].hp).toBe(lone.members[0].maxHp); expect(stay.every(u => u.hp < u.maxHp)).toBe(true)
  })
  it("does not care whose wall it hits: led in front of the enemy's wall, it damages it", () => {
    const { s, go } = field({ obstacles: [{ k: 'palisade', x: 400, y: 100, w: 14, h: 400 }] }); place(s, 'khaki', many('rifle', 8), 340, 300, 6); go(9)
    expect(s.walls.some(w => w.hp < w.max)).toBe(true)
  })
  it('falls quiet for good once we hold the place it stands at', () => {
    const { s, go } = field({ points: [{ id: 'throne', name: 'Throne', x: 700, y: 500, r: 60, owner: 'khaki' }] }), men = place(s, 'khaki', many('rifle', 8), 380, 300, 12); go(12)
    expect(greatView(s, G).quiet).toBe(true); expect(greatView(s, G).mark).toBeNull(); expect(men.members.every(u => u.hp === u.maxHp)).toBe(true)
  })
})

describe('Its parts fit together', () => {
  it('every film has a scene and a song: the chapters, the lost battles, and the victory reel after the last battle', () => {
    expect(CAMPAIGNS.at(-1)!.slots.at(-1)).toHaveProperty('finale', true); expect(ENDING.reel.length).toBeGreaterThan(0)
    for (const id of [...ENDING.reel, ...CAMPAIGNS.flatMap(c => (c.opening ? [c.opening] : []))]) { const f = CINEMATICS[id]; expect(f, id).toBeTruthy(); expect(FILM_SCENES[f.scene], id).toBeTruthy(); expect(THEMES[f.music], id).toBeTruthy(); for (const l of FILM_SCENES[f.scene]) expect(f.depth[l.depth], `${id} ${l.depth}`).toBeTypeOf('number') }
    for (const [id, act] of Object.entries(LOSS_ACTS)) { expect(LOSS.names[id], id).toBeTruthy(); for (const c of act.cues) expect(SOUNDS[c[1]], `${id} ${c[1]}`).toBeTruthy() }
  })
  const played = CAMPAIGNS.flatMap(c => c.slots.flatMap(s => ('mission' in s ? [s.mission] : [])))
  it('every battle has a map, a briefing, a song and props that exist', () => {
    for (const id of played) {
      const m = MAPS.custom.find(m => m.id === id)!
      expect(m, id).toBeTruthy(); expect(BRIEFINGS[id], id).toBeTruthy(); expect(THEMES[m.music ?? ''], id).toBeTruthy()
      for (const p of m.props ?? []) expect(PROPS[p.k], `${id} ${p.k}`).toBeTruthy()
      const { speed, carnage, thrift } = m.medals
      expect(speed[0]).toBeLessThan(speed[1]); expect(carnage[0] > carnage[1] && carnage[1] > carnage[2]).toBe(true); expect(thrift[0] > thrift[1] && thrift[1] > thrift[2]).toBe(true)
    }
    for (const id of [TITLE.music.theme, ENDING.music.theme]) expect(THEMES[id], id).toBeTruthy()
    expect(STINGS.victory.hash && STINGS.defeat.hash).toBeTruthy()
  })
  it('its supplies leave a wagon standing, not a drop pod from another game', () => {
    const s = arena(), left: string[] = []
    s.powers = ['supply']; s.powerReadyAt.supply = 0; s.callPower('supply', { x: 450, y: 400 })
    while (s.t < 20) { s.tick(); for (const e of s.events) if (e.e === 'decal') left.push(e.k) }
    expect(left).toContain('crate'); expect(left).not.toContain('supplyPod')
  })
  it('every sound its powers and weapons ask for exists', () => {
    for (const p of Object.values(POWERS)) if (p.sound) expect(SOUNDS[p.sound], p.name).toBeTruthy()
    for (const k of ['clash', 'parry', 'charge', 'bow', 'thud']) expect(SOUNDS[k], k).toBeTruthy()
  })
  it('its own words never speak of guns, tanks, planes or radios', () => {
    const said = (o: unknown): string[] => typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(said) : []
    const words = said([LINES_CHANGES, UI_CHANGES, MAPS.custom.map(m => m.briefing)]).join('\n').replace(/\{\w+\}/g, '')
    expect(words).not.toMatch(/\b(tanks?|bazookas?|rifle(?:men|s)?|machine guns?|MG|radio|HQ|lieutenant|khaki|olive|plane|flak)\b/i)
  })
})
