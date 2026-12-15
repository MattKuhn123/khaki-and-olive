// Emplacements: olive strongpoints the map maker drops in the map lab.
// A pillbox is a concrete bunker whose MG or bazooka crew never leaves it; the weapon in the slit
// tells you what to send. A flak gun shoots down planes and drops called within its reach while its
// crew lives; artillery still works, and blasts, engineers or a dead crew take it out.
import { afterEach, describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { inSlit, Sim } from '../src/sim/sim'
import { flakLive, flakOver } from '../src/sim/emplacements'
import { arena, place, run } from './helpers'

const PILL = (crew: 'mg' | 'bazooka', blow = false) => ({ k: 'pill' as const, x: 400, y: 200, w: STATS.pillbox.w, h: STATS.pillbox.h, crew, ...(blow ? { blow: true } : {}) })
const FLAK = (r = STATS.flak.reach) => ({ k: 'flak' as const, x: 450, y: 200, r })
const olive = (sim: Sim) => sim.units.filter(u => u.side === 'olive')
const saved = { shootDown: STATS.flak.shootDown }
afterEach(() => { STATS.flak.shootDown = saved.shootDown })

describe('Pillboxes', () => {
  it(`come manned: ${STATS.pillbox.crew} olive men carrying what the map maker picked (MG or bazooka)`, () => {
    for (const k of ['mg', 'bazooka'] as const) {
      const sim = arena({ obstacles: [PILL(k)] }), crew = olive(sim)
      expect(crew).toHaveLength(STATS.pillbox.crew)
      expect(crew.every(u => u.kind === k && sim.world.buildingAt(u)?.pill === k)).toBe(true)
    }
  })
  it(`a new one in the map lab is ${STATS.pillbox.w} x ${STATS.pillbox.h} px, and it is a building men can be inside`, () => {
    const sim = arena({ obstacles: [PILL('mg')] }), o = sim.world.ob[0]
    expect([o.k, o.w, o.h, o.enter]).toEqual(['bld', STATS.pillbox.w, STATS.pillbox.h, true])
  })
  it('the crew never leaves it, whatever comes at them', () => {
    const sim = arena({ obstacles: [PILL('mg')] }), at = olive(sim).map(u => ({ x: u.x, y: u.y }))
    place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 300, 420)
    run(sim, 20)
    olive(sim).filter(u => u.alive).forEach(u => { const i = olive(sim).indexOf(u); expect(Math.hypot(u.x - at[i].x, u.y - at[i].y)).toBeLessThan(1) })
  })
  it(`bullets from outside are worth x${STATS.pillbox.hitChance} against the men inside (a plain building: x${STATS.buildings.hitChance})`, () => {
    const sim = arena({ obstacles: [PILL('mg')] }), m = olive(sim)[0]
    expect(sim.world.coverMult({ x: m.x, y: m.y + 200 }, m, 0.5, 0.7)).toBeCloseTo(STATS.pillbox.hitChance)
    expect(STATS.pillbox.hitChance).toBeLessThan(STATS.buildings.hitChance)
  })
  it('once its crew is dead it is an empty bunker: khaki men can walk in and get its cover', () => {
    const sim = arena({ obstacles: [PILL('bazooka')] })
    for (const u of olive(sim)) sim.kill(u, 'burst')
    const sq = place(sim, 'khaki', ['rifle'], 420, 330)
    sim.issue(sq, 'move', 420, 216, true)
    run(sim, 8)
    const m = sq.members[0]
    expect(sim.world.buildingAt(m)?.pill).toBe('bazooka')
  })
  it(`one marked "fires out of its slit only" shoots south, ${STATS.pillbox.arc} radians either side, and never behind or beside it`, () => {
    const pill = { ...PILL('mg'), slit: true }, P = { x: pill.x + pill.w / 2, y: pill.y + pill.h / 2 }, R = STATS.weapons.mg.range * 0.8
    expect(inSlit(P, { x: P.x, y: P.y + 100 })).toBe(true)
    expect(inSlit(P, { x: P.x + Math.cos(Math.PI / 2 + STATS.pillbox.arc - 0.05) * 100, y: P.y + Math.sin(Math.PI / 2 + STATS.pillbox.arc - 0.05) * 100 })).toBe(true)
    expect(inSlit(P, { x: P.x + Math.cos(Math.PI / 2 + STATS.pillbox.arc + 0.05) * 100, y: P.y + Math.sin(Math.PI / 2 + STATS.pillbox.arc + 0.05) * 100 })).toBe(false)
    expect(inSlit(P, { x: P.x, y: P.y - 100 })).toBe(false)
    // men behind it: the crew never shoots; the same men in front get shot at
    const behind = arena({ obstacles: [pill] }), b = place(behind, 'khaki', ['rifle', 'rifle'], P.x, P.y - R)
    behind.issue(b, 'defend', P.x, P.y - R, true); run(behind, 12)
    expect(olive(behind).some(u => u.lastFired > 0)).toBe(false)
    const front = arena({ obstacles: [pill] }), f = place(front, 'khaki', ['rifle', 'rifle'], P.x, P.y + R)
    front.issue(f, 'defend', P.x, P.y + R, true); run(front, 12)
    expect(olive(front).some(u => u.lastFired > 0)).toBe(true)
    // left plain, it fires all round
    const round = arena({ obstacles: [PILL('mg')] }), r = place(round, 'khaki', ['rifle', 'rifle'], P.x, P.y - R)
    round.issue(r, 'defend', P.x, P.y - R, true); run(round, 12)
    expect(olive(round).some(u => u.lastFired > 0)).toBe(true)
  })
  it('engineers can blow one up when the map maker ticks it: it goes up with its crew', () => {
    const sim = arena({ obstacles: [PILL('mg', true)] })
    expect(sim.jobs.map(j => j.k)).toEqual(['blowBld'])
  })
})

describe('Flak guns', () => {
  it(`come with ${STATS.flak.crew} riflemen who never leave the sandbag ring (radius ${STATS.flak.size} px, nobody walks through it)`, () => {
    const sim = arena({ obstacles: [FLAK()] }), crew = olive(sim)
    expect(crew).toHaveLength(STATS.flak.crew)
    expect(crew.every(u => u.kind === 'rifle' && u.stay)).toBe(true)
    expect(sim.world.ob[0].r).toBe(STATS.flak.size); expect(sim.world.ob[0].block).toBe(true)
  })
  it(`reach ${STATS.flak.reach} px unless the map maker sets another`, () => {
    const sim = arena({ obstacles: [FLAK(), { k: 'flak', x: 100, y: 100, r: 120 }] })
    expect(sim.flaks.map(f => f.reach)).toEqual([STATS.flak.reach, 120])
    expect(flakOver(sim, { x: 450, y: 200 + STATS.flak.reach - 5 })).toHaveLength(1)
    expect(flakOver(sim, { x: 450, y: 200 + STATS.flak.reach + 5 })).toHaveLength(0)
  })
  it(`each gun gets one shot at a plane in its reach: down with chance ${STATS.flak.shootDown}, and it drops nothing`, () => {
    STATS.flak.shootDown = 1
    const sim = arena({ obstacles: [FLAK()] }); sim.cp = 15
    sim.callPower('air', { x: 450, y: 260 })
    run(sim, 6)
    expect(sim.events.some(e => e.e === 'callout' && e.text === 'SHOT DOWN')).toBe(true)
    expect(sim.shells.filter(s => s.bomb)).toHaveLength(0)
    STATS.flak.shootDown = 0
    const s2 = arena({ obstacles: [FLAK()] }); s2.cp = 15
    s2.callPower('air', { x: 450, y: 260 }); run(s2, 6)
    expect(s2.events.some(e => e.e === 'callout' && e.text === 'SHOT DOWN')).toBe(false)
  })
  it(`over many runs about ${STATS.flak.shootDown * 100}% of bombers going over one gun come down`, () => {
    let down = 0
    for (let seed = 1; seed <= 60; seed++) {
      const sim = arena({ obstacles: [FLAK()], seed }); sim.cp = 15
      sim.callPower('air', { x: 450, y: 260 }); run(sim, 6)
      if (sim.events.some(e => e.e === 'callout' && e.text === 'SHOT DOWN')) down++
    }
    expect(down / 60).toBeGreaterThan(STATS.flak.shootDown - 0.2); expect(down / 60).toBeLessThan(STATS.flak.shootDown + 0.2)
  })
  it(`a downed plane slows to x${STATS.flak.glide} speed, falls for ${STATS.flak.fall} s and crashes: a blast (${STATS.flak.crashRadius} px, ${STATS.flak.crashDamage} damage) that hurts olive only`, () => {
    STATS.flak.shootDown = 1
    const crash = (side: 'olive' | 'khaki') => {
      const sim = arena({ obstacles: [FLAK(500)] }); sim.cp = 15
      sim.callPower('para', { x: 820, y: 250 }) // far off to the side, out of the flak crew's rifle range
      const pl = sim.planes[0]
      for (let i = 0; i < 60 * 8 && pl.downAt == null; i++) sim.tick()
      expect(pl.downAt).not.toBeUndefined()
      const go = pl.speed * STATS.flak.glide * STATS.flak.fall, at = { x: pl.x + pl.vx * go, y: pl.y + pl.vy * go }
      const man = place(sim, side, ['rifle'], at.x, at.y).members[0]
      run(sim, STATS.flak.fall + 0.2)
      return { sim, man }
    }
    const a = crash('olive'); expect(a.man.hp).toBeLessThan(a.man.maxHp)
    const { sim, man } = crash('khaki'); expect(man.hp).toBe(man.maxHp)
    expect(sim.paraFall).toHaveLength(0) // the paratroopers never jumped
  })
  it(`a supply drop or a UAV called into its reach can be shot down too (the UAV still sees for ${STATS.flak.uavLife} s)`, () => {
    STATS.flak.shootDown = 1
    const sim = arena({ obstacles: [FLAK()] })
    sim.callPower('supply', { x: 450, y: 260 }); expect(sim.crates).toHaveLength(0)
    sim.callPower('uav', { x: 450, y: 260 }); expect(sim.uavs[0].until - sim.t).toBeCloseTo(STATS.flak.uavLife)
  })
  it(`gunships in its reach take ${STATS.flak.vsHeli} damage a second`, () => {
    const sim = arena({ obstacles: [FLAK(400)] }); sim.cp = 15
    sim.callPower('heli', { x: 450, y: 300 })
    const h = sim.helis[0]
    for (let i = 0; i < 60 * 20 && h.state !== 'hover'; i++) sim.tick()
    const hp = h.hp; run(sim, 1)
    expect(hp - h.hp).toBeGreaterThanOrEqual(STATS.flak.vsHeli * 0.95)
  })
  it('artillery is not an air power: flak never stops it', () => {
    STATS.flak.shootDown = 1
    const sim = arena({ obstacles: [FLAK()] }); sim.cp = 15
    sim.callPower('arty', { x: 450, y: 260 })
    expect(sim.shells.length).toBe(STATS.powers.arty.shells)
  })
  it(`khaki blasts within ${STATS.flak.size} px chip its ${STATS.flak.hp} hp; at 0 the gun and its crew are wrecked`, () => {
    const sim = arena({ obstacles: [FLAK()] }), f = sim.flaks[0]
    sim.explode(f.x, f.y, 30, 100, null, 0.5, 'khaki'); expect(f.hp).toBeLessThan(STATS.flak.hp); expect(f.dead).toBe(false)
    for (let i = 0; i < 20 && !f.dead; i++) sim.explode(f.x, f.y, 30, 100, null, 0.5, 'khaki')
    expect(f.dead).toBe(true); expect(olive(sim).every(u => !u.alive)).toBe(true)
  })
  it('kill its crew and it falls silent: planes fly over it untouched', () => {
    STATS.flak.shootDown = 1
    const sim = arena({ obstacles: [FLAK()] }); sim.cp = 15
    for (const u of olive(sim)) sim.kill(u, 'burst')
    expect(flakLive(sim, sim.flaks[0])).toBe(false)
    sim.callPower('air', { x: 450, y: 260 }); run(sim, 6)
    expect(sim.events.some(e => e.e === 'callout' && e.text === 'SHOT DOWN')).toBe(false)
  })
  it('engineers can blow it up like a building, and it puts them on the roster', () => {
    const sim = arena({ obstacles: [FLAK()] })
    expect(sim.jobs.map(j => [j.k, j.name, j.flak])).toEqual([['blowBld', 'flak gun', true]])
    expect(sim.roster).toContain('engineer')
  })
})
