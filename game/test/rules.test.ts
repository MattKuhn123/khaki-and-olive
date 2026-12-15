// How Khaki & Olive works, one rule per test. Every number comes from src/data/stats.ts.
// Run `npm run rulebook` to turn these into RULEBOOK.md.
import { describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { rangeSandbox as sandbox } from './test-range'
import { runBotGame } from '../src/bot/bot'
import { duelStats } from '../src/bot/duel'
import { reportData } from '../src/sim/report'
import { AIM_MIN, centroid, Sim } from '../src/sim/sim'
import { angleDiff, dist } from '../src/sim/geom'
import { inSector, sameSector, sectorName } from '../src/sim/sectors'
import { SECTOR_LINES } from '../src/data/lines'
import { arena, place, run } from './helpers'

describe('Riflemen: cheap, endless grunts', () => {
  it('nobody respawns: a fallen rifleman stays down', () => {
    const sim = arena({ rifles: true })
    const man = sim.squads[0].members[3]
    sim.kill(man, 'melt')
    run(sim, 60)
    expect(man.alive).toBe(false)
  })
  it(`a lost rifle squad's replacement of ${STATS.riflemen.squadSize} men can arrive ${STATS.riflemen.cooldown} s after the last, and takes ${STATS.riflemen.cost} from the reserves`, () => {
    const sim = arena({ rifles: true })
    expect(sim.callRifles()).toBeNull() // both rifle places are filled
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    const before = sim.reserves
    run(sim, STATS.riflemen.cooldown + 3)
    const sq = sim.callRifles()
    expect(sq).not.toBeNull()
    expect(sim.aliveOf(sq!).length).toBe(STATS.riflemen.squadSize)
    expect(sim.reserves).toBe(before - STATS.riflemen.cost)
  })
  it('fresh rifle squads arrive at the command post nearest where you want them', () => {
    const sim = arena({ rifles: true, points: [{ id: 'hill', name: 'Hill', x: 450, y: 150, r: 60, owner: 'khaki' }] })
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    run(sim, STATS.riflemen.firstReady + 0.1)
    const sq = sim.callRifles({ x: 450, y: 150 })!
    expect(sq.members[0].y).toBeLessThan(220)
  })
  it('a rifle squad comes only for an empty rifle place on the map\'s roster: two places, two squads', () => {
    const sim = arena({ rifles: true })
    expect(sim.vacancies('rifles')).toBe(0)
    sim.rifles.readyAt = 0
    expect(sim.riflesReady()).toBe(false)
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    expect(sim.vacancies('rifles')).toBe(1)
    expect(sim.riflesReady()).toBe(true)
  })
  it(`a roster holds at most ${STATS.fieldCap} squads, riflemen and specials together; the rest are dropped`, () => {
    const sim = arena({ roster: Array.from({ length: 9 }, (_, i) => ({ id: i % 2 ? 'mg' : 'rifles', start: true })) })
    expect(sim.slots.length).toBe(STATS.fieldCap)
    expect(sim.squadsOnField()).toBe(STATS.fieldCap)
  })
  it(`every squad is named by its type and a number: ${STATS.riflemen.short} 1, ${STATS.riflemen.short} 2... tagged R1, R2... on the map, like ${STATS.specials.mg.short} 1 (G1) or ${STATS.specials.tank.short} 1 (T1)`, () => {
    const sim = arena({ rifles: true })
    const first = sim.squads.filter(q => q.role === 'rifle')
    expect(first.map(q => q.name)).toEqual(first.map((_, i) => `${STATS.riflemen.short} ${i + 1}`))
    for (const q of first) for (const m of q.members) sim.kill(m, 'melt')
    sim.rifles.readyAt = 0
    const fresh = sim.callRifles()!
    expect(fresh.name).toBe(`${STATS.riflemen.short} ${first.length + 1}`)
    expect(fresh.key).toBe(`R${first.length + 1}`)
    sim.specials.mg.readyAt = 0
    const mg = sim.callSpecial('mg')!
    expect(mg.name).toBe(`${STATS.specials.mg.short} 1`)
    expect(mg.key).toBe('G1')
  })
  it(`riflemen are tuned like any special: their card and requisition line say "${STATS.riflemen.label}" with the hint "${STATS.riflemen.beats}", and a new name carries into the field`, () => {
    const was = STATS.riflemen.short
    STATS.riflemen.short = 'Grunts'
    try {
      const sim = arena({ rifles: true })
      expect(sim.squads.find(q => q.role === 'rifle')!.name).toBe('Grunts 1')
    } finally { STATS.riflemen.short = was }
    expect(STATS.riflemen.label.length).toBeGreaterThan(0)
    expect(STATS.riflemen.beats.length).toBeGreaterThan(0)
  })
  it('a wiped-out rifle squad is gone for good: its card disappears', () => {
    const sim = arena({ rifles: true })
    const first = sim.squads[0]
    for (const m of first.members) sim.kill(m, 'melt')
    run(sim, 5)
    expect(sim.squads.includes(first)).toBe(false)
  })
  it('losing riflemen does not count against Thrift', () => {
    const sim = arena({ rifles: true })
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    expect(sim.stats.riflesLost).toBe(STATS.riflemen.squadSize)
    expect(sim.stats.specialsLost).toBe(0)
  })
  it('riflemen lob grenades at a tank that gets close: grunts can kill armor, slowly', () => {
    const sim = arena()
    const tank = place(sim, 'olive', ['tank'], 450, 300).members[0]; tank.cool = 1e9 // it holds its fire, so the men live to keep throwing
    place(sim, 'khaki', ['rifle', 'rifle', 'rifle', 'rifle'], 410, 300 + STATS.grenade.range - 15)
    run(sim, 4 * STATS.grenade.cooldown)
    expect(tank.hp).toBeLessThan(tank.maxHp - STATS.grenade.damage)
  })
})

describe('Special units: called in from a command post', () => {
  it('each map picks which specials its command post offers (map lab Mission tab); a map that picks none offers them all', () => {
    expect(arena({ specials: ['mg', 'tank'] }).roster).toEqual(['mg', 'tank'])
    expect(arena({ specials: ['mg', 'tank'] }).callSpecial('bazooka')).toBeNull()
    expect(arena().roster).toEqual(Object.keys(STATS.specials).filter(k => k !== 'engineer'))
  })
  it('a special costs its price in reserves when it arrives: an MG team, a bazooka team, a tank, a flamer, engineers', () => {
    const sim = arena({ reserves: 100 })
    for (const id of ['mg', 'bazooka', 'tank', 'flame'] as const) {
      sim.specials[id].readyAt = 0
      const before = sim.reserves
      expect(sim.callSpecial(id)).not.toBeNull()
      expect(before - sim.reserves).toBe(STATS.specials[id].cost)
    }
    expect(STATS.specials.engineer.cost).toBeGreaterThan(0)
  })
  it('a squad the reserves cannot pay for does not come', () => {
    const sim = arena({ reserves: STATS.specials.tank.cost - 1 })
    sim.specials.tank.readyAt = 0
    expect(sim.specialReady('tank')).toBe(false)
    expect(sim.callSpecial('tank')).toBeNull()
  })
  it('after one arrives, the next of its kind waits out the cooldown', () => {
    const sim = arena()
    sim.specials.bazooka.readyAt = 0
    const sq = sim.callSpecial('bazooka')!
    expect(sq).not.toBeNull()
    for (const m of sq.members) sim.kill(m, 'melt')
    expect(sim.specialReady('bazooka')).toBe(false)
    run(sim, STATS.specials.bazooka.cooldown + 0.1)
    expect(sim.specialReady('bazooka')).toBe(true)
  })
  it('specials arrive at the command post nearest where you need them', () => {
    const sim = arena({ points: [{ id: 'hill', name: 'Hill', x: 450, y: 100, r: 60, owner: 'khaki' }, { id: 'base', name: 'Trucks', x: 450, y: 550, r: 60, owner: 'khaki', base: true }] })
    sim.specials.mg.readyAt = 0
    const sq = sim.callSpecial('mg', { x: 450, y: 150 })!
    expect(sq.members[0].y).toBeLessThan(200)
  })
  it('every special lost counts against Thrift', () => {
    const sim = arena()
    sim.specials.tank.readyAt = 0
    const sq = sim.callSpecial('tank')!
    const tank = sq.members[0]
    sim.kill(tank, 'burst')
    run(sim, 60)
    expect(tank.alive).toBe(false)
    expect(sim.stats.specialsLost).toBe(1)
  })
  it(`the tank is the first special that isn't ready at the start: it arrives after ${STATS.specials.tank.firstReady} s`, () => {
    const sim = arena()
    expect(sim.specialReady('tank')).toBe(STATS.specials.tank.firstReady === 0)
    run(sim, STATS.specials.tank.firstReady + 0.1)
    expect(sim.specialReady('tank')).toBe(true)
  })
})

describe('The triangle: machine gunners beat bazookas, bazookas beat tanks, tanks beat machine gunners', () => {
  const SEEDS = 15
  it('an MG team beats a bazooka team most of the time, but not always', () => {
    const r = duelStats(['mg', 'mg'], ['bazooka', 'bazooka'], SEEDS)
    expect(r.win).toBeGreaterThanOrEqual(0.6)
  })
  it('a bazooka team beats a tank most of the time', () => {
    const r = duelStats(['bazooka', 'bazooka'], ['tank'], SEEDS)
    expect(r.win).toBeGreaterThanOrEqual(0.6)
  })
  it('a tank beats an MG team most of the time', () => {
    const r = duelStats(['tank'], ['mg', 'mg'], SEEDS)
    expect(r.win).toBeGreaterThanOrEqual(0.6)
  })
})

describe('Weapons', () => {
  it(`bullets barely scratch a tank: rifles do ${STATS.weapons.rifle.vsArmor * 100}% damage to armor`, () => {
    const sim = arena()
    const tank = place(sim, 'olive', ['tank'], 450, 200).members[0]
    const man = place(sim, 'khaki', ['rifle'], 450, 350).members[0]
    ;(sim as any).shoot(man, tank)
    expect(tank.maxHp - tank.hp).toBeLessThanOrEqual(STATS.weapons.rifle.damage * 1.2 * STATS.weapons.rifle.vsArmor + 0.01)
  })
  it('a bazooka rocket is a real projectile that takes time to fly', () => {
    const sim = arena()
    const tank = place(sim, 'olive', ['tank'], 450, 150).members[0]
    const baz = place(sim, 'khaki', ['bazooka'], 450, 350).members[0]
    ;(sim as any).shoot(baz, tank)
    expect(sim.rockets.length).toBe(1)
    expect(tank.hp).toBe(tank.maxHp)
  })
  it(`a rocket aimed at a man mostly overshoots him: accuracy against men is x${STATS.weapons.bazooka.vsSoftAccuracy}`, () => {
    const sim = arena()
    const man = place(sim, 'olive', ['rifle'], 450, 150).members[0]
    const baz = place(sim, 'khaki', ['bazooka'], 450, 350).members[0]
    let direct = 0
    for (let i = 0; i < 200; i++) { (sim as any).shoot(baz, man); direct += sim.rockets.pop()!.direct ? 1 : 0 }
    expect(direct / 200).toBeLessThan(0.35)
  })
  it('the flamethrower ignores cover and only burns what is in front of it', () => {
    const sim = arena({ obstacles: [{ k: 'bags', x: 420, y: 260, w: 60, h: 10 }] })
    const behind = place(sim, 'olive', ['rifle'], 450, 245).members[0]
    const side = place(sim, 'olive', ['rifle'], 380, 320).members[0]
    const flamer = place(sim, 'khaki', ['flame'], 450, 320).members[0]
    for (let i = 0; i < 4; i++) (sim as any).shoot(flamer, behind)
    expect(behind.hp).toBeLessThan(behind.maxHp)
    expect(side.hp).toBe(side.maxHp)
  })
  it(`hard cover between shooter and target cuts the hit chance to ${STATS.coverHard * 100}%`, () => {
    const sim = arena({ obstacles: [{ k: 'bags', x: 420, y: 260, w: 60, h: 10 }] })
    const t = place(sim, 'olive', ['rifle'], 450, 250).members[0]
    const s = place(sim, 'khaki', ['rifle'], 450, 400).members[0]
    const open = place(sim, 'olive', ['rifle'], 600, 250).members[0]
    const s2 = place(sim, 'khaki', ['rifle'], 600, 400).members[0]
    const a = (sim as any).hitChance(s, t, 150), b = (sim as any).hitChance(s2, open, 150)
    expect(a / b).toBeCloseTo(STATS.coverHard, 5)
  })
})

describe('Stray bullets', () => {
  it('a missed shot keeps flying and can hit the next enemy in its path', () => {
    const sim = arena()
    const shooter = place(sim, 'khaki', ['rifle'], 450, 450).members[0]
    const target = place(sim, 'olive', ['rifle'], 450, 300).members[0]
    const behind = place(sim, 'olive', ['rifle'], 450, 250).members[0]
    let hits = 0
    for (let i = 0; i < 100; i++) if (sim.strayRound(shooter, target, 450, 290)?.u === behind) hits++
    expect(hits).toBeGreaterThan(20)
  })
  it('friendly fire is off: a stray bullet passes harmlessly through your own men', () => {
    expect(STATS.friendlyFire).toBe(false)
    const sim = arena()
    const shooter = place(sim, 'khaki', ['rifle'], 450, 450).members[0]
    const target = place(sim, 'olive', ['rifle'], 450, 200).members[0]
    place(sim, 'khaki', ['rifle'], 450, 300)
    for (let i = 0; i < 50; i++) expect(sim.strayRound(shooter, target, 450, 190)?.u.side).not.toBe('khaki')
  })
  it('turning friendly fire on in the stats file lets strays hit your own men again', () => {
    STATS.friendlyFire = true
    try {
      const sim = arena()
      const shooter = place(sim, 'khaki', ['rifle'], 450, 450).members[0]
      const target = place(sim, 'olive', ['rifle'], 450, 200).members[0]
      const mine = place(sim, 'khaki', ['rifle'], 450, 300).members[0]
      let hits = 0
      for (let i = 0; i < 100; i++) if (sim.strayRound(shooter, target, 450, 190)?.u === mine) hits++
      expect(hits).toBeGreaterThan(20)
    } finally { STATS.friendlyFire = false }
  })
  it('a wall stops a stray round', () => {
    const sim = arena({ obstacles: [{ k: 'bld', x: 400, y: 260, w: 100, h: 20 }] })
    const shooter = place(sim, 'khaki', ['rifle'], 450, 450).members[0]
    const target = place(sim, 'olive', ['rifle'], 450, 300).members[0]
    place(sim, 'olive', ['rifle'], 450, 230)
    for (let i = 0; i < 50; i++) expect(sim.strayRound(shooter, target, 450, 290)).toBeNull()
  })
  it('soldiers off to the side of the bullet line are safe', () => {
    const sim = arena()
    const shooter = place(sim, 'khaki', ['rifle'], 450, 450).members[0]
    const target = place(sim, 'olive', ['rifle'], 450, 300).members[0]
    place(sim, 'olive', ['rifle'], 450 + STATS.stray.width + 10, 250)
    for (let i = 0; i < 50; i++) expect(sim.strayRound(shooter, target, 450, 290)).toBeNull()
  })
})

describe('Objectives', () => {
  const pt = { id: 'hill', name: 'Hill', x: 450, y: 300, r: 70, owner: 'olive' as const }
  it(`three men standing in an empty circle take it in about ${Math.round(200 / (Math.min(3, STATS.capture.maxMen) * STATS.capture.ratePerMan))} s`, () => {
    const sim = arena({ points: [pt] })
    place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 300)
    run(sim, 200 / (Math.min(3, STATS.capture.maxMen) * STATS.capture.ratePerMan) * 1.1 + 1)
    expect(sim.point('hill').owner).toBe('khaki')
  })
  it('no capture while any enemy is inside the circle', () => {
    const sim = arena({ points: [pt] })
    place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 300)
    const o = place(sim, 'olive', ['rifle'], 480, 330); o.members[0].hp = 1e9
    run(sim, 5)
    expect(sim.point('hill').prog).toBe(-100)
  })
  it(`taking a point earns ${STATS.commandPoints.perCapture} command points`, () => {
    const sim = arena({ points: [pt] })
    const before = sim.cp
    place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 300)
    run(sim, 200 / (Math.min(3, STATS.capture.maxMen) * STATS.capture.ratePerMan) * 1.1 + 1)
    expect(sim.cp - before).toBeGreaterThanOrEqual(STATS.commandPoints.perCapture)
  })
  it('Operation Sandbox is lost if olive overruns the khaki trucks', () => {
    const sim = new Sim(sandbox, { seed: 1, events: false })
    sim.point('rally').prog = -100; sim.point('rally').owner = 'olive'
    sim.tick()
    expect(sim.over?.result).toBe('lose')
  })
})

describe('Orders: pick a squad, pick a sector, Attack or Defend', () => {
  // the test arena is 900 x 600: four columns (A-D, 225 px) and three rows (1-3, 200 px). C2 is x 450-675, y 200-400.
  const C2 = { i: 2, j: 1 }
  const inC2 = (sim: Sim, p: { x: number; y: number }) => inSector(sim.grid, C2, p)
  it('the map is split into sectors named like a field map: letters across the top, numbers down the side, A1 top-left', () => {
    const sim = new Sim(sandbox, { seed: 1, events: false })
    expect(sim.grid.cols).toBe(4); expect(sim.grid.rows).toBe(4)
    expect(sectorName(sim.sectorOf({ x: 10, y: 10 }))).toBe('A1')
    expect(sectorName(sim.sectorOf({ x: 1490, y: 940 }))).toBe('D4')
  })
  it('sector lines follow the ground: in Sandbox the Mast is A1, the Well C2 and the trucks B4, each whole inside its sector', () => {
    const sim = new Sim(sandbox, { seed: 1, events: false })
    const whole = (id: string, name: string) => {
      const p = sim.point(id); expect(sectorName(sim.sectorOf(p))).toBe(name)
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) expect(sectorName(sim.sectorOf({ x: p.x + dx * p.r, y: p.y + dy * p.r }))).toBe(name)
    }
    whole('mast', 'A1'); whole('well', 'C2'); whole('rally', 'B4')
    // each olive garrison starts inside one sector
    for (const sq of sim.squads.filter(q => q.side === 'olive')) expect(new Set(sq.members.map(m => sectorName(sim.sectorOf(m)))).size).toBe(1)
  })
  it('Defend: the squad goes into the sector carefully, takes cover there and stays inside it', () => {
    const sim = arena({ obstacles: [{ k: 'bags', x: 560, y: 300, w: 60, h: 10 }] })
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 420, 500)
    sim.sectorOrder(sq, 'defend', C2)
    expect(sq.order.type).toBe('defend'); expect(sq.order.stance).toBe('cautious')
    expect(sim.activity(sq)).toBe('moving')
    run(sim, 25)
    for (const m of sq.members) expect(inC2(sim, m)).toBe(true)
    expect(sim.activity(sq)).toBe('cover')
  })
  it('Defend: enemies outside the sector are left alone, even in plain sight', () => {
    const sim = arena(); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 520, 300)
    for (const m of sq.members) m.hp = 1e9
    sim.sectorOrder(sq, 'defend', C2); run(sim, 8)
    const c0 = centroid(sq.members)
    const e = place(sim, 'olive', ['rifle'], 300, 60).members[0]; e.hp = 1e9
    run(sim, 12)
    expect(dist(centroid(sq.members), c0)).toBeLessThan(30)
    for (const m of sq.members) expect(inC2(sim, m)).toBe(true)
  })
  it('Defend: an enemy who comes into the sector gets fought: men out of sight of it move to firing spots inside the sector', () => {
    // a building in the middle of C2 hides an olive rifleman in its corner from the defenders
    const sim = arena({ obstacles: [{ k: 'bld', x: 590, y: 230, w: 40, h: 90 }] }); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 470, 380)
    for (const m of sq.members) m.hp = 1e9
    sim.sectorOrder(sq, 'defend', C2); run(sim, 8)
    const e = place(sim, 'olive', ['rifle'], 650, 225).members[0]; e.hp = 1e9
    const blind = sq.members.filter(m => !sim.los(m, e)).length
    run(sim, 15)
    expect(blind).toBeGreaterThan(0)
    expect(sq.members.filter(m => !sim.los(m, e)).length).toBeLessThan(blind)
    for (const m of sq.members) expect(inC2(sim, m)).toBe(true)
  })
  it('Defend: once the fight is over, the men go back to their spots', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle'], 520, 300)
    sim.sectorOrder(sq, 'defend', C2); run(sim, 8)
    const m = sq.members[0], post = { ...m.post! }
    m.x += 50; m.path = null
    run(sim, 10)
    expect(dist(m, post)).toBeLessThan(25)
  })
  it('Attack: the squad runs in, shooting on the move, and goes after an enemy inside the sector', () => {
    const sim = arena(); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 420, 560)
    const e = place(sim, 'olive', ['rifle'], 620, 230).members[0]; e.hp = 1e9
    run(sim, 0.5)
    sim.sectorOrder(sq, 'attack', C2)
    expect(sq.order.stance).toBe('aggressive')
    expect(sq.order.target).toBe(e); expect(sim.activity(sq)).toBe('attack')
    const d0 = dist(centroid(sq.members), e)
    run(sim, 4)
    expect(dist(centroid(sq.members), e)).toBeLessThan(d0 - 40)
  })
  it('Attack on a sector with an enemy objective in it: the men fight their way in and capture it', () => {
    const sim = arena({ points: [{ id: 'hill', name: 'Hill', x: 560, y: 300, r: 70, owner: 'olive' }] })
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle', 'rifle'], 400, 520)
    sim.sectorOrder(sq, 'attack', C2)
    expect(sq.order.type).toBe('attack')
    run(sim, 40)
    for (const m of sq.members) expect(Math.hypot(m.x - 560, m.y - 300)).toBeLessThan(70)
    expect(sim.point('hill').owner).toBe('khaki')
  })
  it('once an attacked sector is clear, the squad holds it: the Attack turns into a Defend ("C2 clear. Digging in!")', () => {
    const sim = arena(); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 420, 560)
    const e = place(sim, 'olive', ['rifle'], 620, 230).members[0]
    run(sim, 0.5); sim.sectorOrder(sq, 'attack', C2); run(sim, 3)
    sim.damage(e, 1e9, 'melt', null)
    let lines: string[] = []
    for (let i = 0; i < 30 && sq.order.goal === 'attack'; i++) { run(sim, 1); lines = lines.concat(sim.drainEvents().flatMap(v => (v.e === 'radio' ? [v.text] : []))) }
    expect(sq.order.goal).toBe('defend'); expect(sq.order.type).toBe('defend')
    expect(lines).toContain(SECTOR_LINES.clear.replace('{s}', 'C2'))
  })
  it('a tank never digs in, so after clearing a sector it says "C2 clear. Holding here." instead', () => {
    const sim = arena(); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['tank'], 420, 560)
    const e = place(sim, 'olive', ['rifle'], 620, 230).members[0]
    run(sim, 0.5); sim.sectorOrder(sq, 'attack', C2); run(sim, 3)
    sim.damage(e, 1e9, 'melt', null)
    let lines: string[] = []
    for (let i = 0; i < 40 && sq.order.goal === 'attack'; i++) { run(sim, 1); lines = lines.concat(sim.drainEvents().flatMap(v => (v.e === 'radio' ? [v.text] : []))) }
    expect(sq.order.goal).toBe('defend')
    expect(lines).toContain(SECTOR_LINES.clearArmor.replace('{s}', 'C2'))
    expect(lines).not.toContain(SECTOR_LINES.clear.replace('{s}', 'C2'))
  })
  it('on the way, the order never changes: an Attack shot at from outside its sector shoots back on the run and keeps going', () => {
    const sim = arena(); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 120, 560)
    for (const m of sq.members) m.hp = 1e9
    const e = place(sim, 'olive', ['rifle'], 260, 380).members[0]; e.hp = 1e9
    sim.sectorOrder(sq, 'attack', C2)
    run(sim, 30)
    expect(sameSector(sq.order.sector, C2)).toBe(true)
    expect(inC2(sim, centroid(sq.members))).toBe(true)
    expect(e.lastShotAt).toBeGreaterThan(0)
  })
  it('Defend goes carefully instead: shot at on the way, the men stop to shoot back', () => {
    const sim = arena(); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 120, 560)
    for (const m of sq.members) m.hp = 1e9
    const e = place(sim, 'olive', ['rifle'], 260, 380).members[0]; e.hp = 1e9
    sim.sectorOrder(sq, 'defend', C2)
    run(sim, 30)
    expect(sameSector(sq.order.sector, C2)).toBe(true)
    expect(inC2(sim, centroid(sq.members))).toBe(false)
  })
  it('Attack: riflemen facing an enemy dug in behind cover sneak round to a side where it has none', () => {
    // an olive rifleman behind sandbags facing south, khaki coming from the south
    const sim = arena({ obstacles: [{ k: 'bags', x: 540, y: 255, w: 60, h: 10 }] }); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 550, 480)
    const t = place(sim, 'olive', ['rifle'], 570, 245).members[0]; t.hp = 1e9
    run(sim, 0.5)
    sim.sectorOrder(sq, 'attack', C2)
    expect(sq.order.type).toBe('flank'); expect(sim.activity(sq)).toBe('flank')
    const spot = { x: sq.order.x, y: sq.order.y }
    expect(sim.world.coverMult(spot, t, STATS.coverHard, STATS.coverScrub)).toBe(1)
  })
  it('flankers that reach the side switch to attacking the target', () => {
    const sim = arena({ obstacles: [{ k: 'bags', x: 540, y: 255, w: 60, h: 10 }] }); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 550, 480)
    const t = place(sim, 'olive', ['rifle'], 570, 245).members[0]; t.hp = 1e9
    for (const m of sq.members) m.hp = 1e9 // this test is about the route, not the fight
    run(sim, 0.5); sim.sectorOrder(sq, 'attack', C2)
    let switched = false
    for (let i = 0; i < 40 && !switched; i++) { for (const m of sq.members) m.supp = 0; run(sim, 1); switched = sq.order.type === 'attack' && sq.order.target === t }
    expect(switched).toBe(true)
  })
  it(`Attack with machine gunners: they stay put and pin the enemy down (x${STATS.orders.suppress.suppression} suppression, even near misses count)`, () => {
    const sim = arena(); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['mg', 'rifle'], 540, 450)
    const t = place(sim, 'olive', ['rifle'], 570, 300).members[0]; t.hp = 1e9
    run(sim, 0.5)
    const before = sq.members.map(m => [m.x, m.y])
    sim.sectorOrder(sq, 'attack', C2)
    expect(sq.order.type).toBe('suppress'); expect(sim.activity(sq)).toBe('pin')
    let pinned = 0
    for (let i = 0; i < 8; i++) { run(sim, 0.5); if (t.supp > STATS.pinnedAt) pinned++ }
    expect(pinned).toBeGreaterThan(3)
    sq.members.forEach((m, i) => expect(Math.hypot(m.x - before[i][0], m.y - before[i][1])).toBeLessThan(3))
  })
  it('pinning fire pins harder than a plain attack', () => {
    let sup = 0, att = 0
    for (const [type, seed] of [['suppress', 1], ['attack', 1], ['suppress', 2], ['attack', 2]] as const) {
      const sim = arena({ seed })
      const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 420, 450)
      const t = place(sim, 'olive', ['rifle'], 450, 300).members[0]; t.hp = 1e9
      run(sim, 0.5); sim.issue(sq, type, t.x, t.y, true, t)
      let total = 0; for (let i = 0; i < 12; i++) { run(sim, 0.5); total += t.supp }
      if (type === 'suppress') sup += total; else att += total
    }
    expect(sup).toBeGreaterThan(att * 1.3)
  })
  it('tanks, bazookas and flamers always charge', () => {
    const sim = arena()
    const t = place(sim, 'olive', ['rifle'], 450, 300).members[0]
    for (const k of ['tank', 'bazooka', 'flame'] as const) expect(sim.attackPlan(place(sim, 'khaki', [k], 420, 450), t)).toBe('attack')
  })
  it('hold on one of your tanks: the squad escorts it, following and staying close', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 300, 500)
    const tank = place(sim, 'khaki', ['tank'], 350, 500).members[0]
    sim.command(sq, tank.x, tank.y, tank)
    expect(sq.order.type).toBe('escort'); expect(sim.activity(sq)).toBe('escort')
    sim.issue(tank.squad, 'move', 650, 200, true)
    run(sim, 25)
    const c = { x: sq.members.reduce((a, m) => a + m.x, 0) / 3, y: sq.members.reduce((a, m) => a + m.y, 0) / 3 }
    expect(Math.hypot(c.x - tank.x, c.y - tank.y)).toBeLessThan(90)
  })
  it('a squad whose men are mostly pinned shows as Pinned, and says which sector it is stuck in', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle'], 520, 300)
    sim.sectorOrder(sq, 'defend', C2)
    for (const m of sq.members) m.supp = 1
    expect(sim.activity(sq)).toBe('pinned')
    run(sim, 0.6)
    expect(sim.drainEvents().some(v => v.e === 'radio' && v.text === SECTOR_LINES.pinned.replace('{s}', 'C2'))).toBe(true)
  })
  it('the radio speaks in sectors: first contact names the sector the enemy is in', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle'], 520, 330)
    place(sim, 'olive', ['rifle'], 520, 180)
    run(sim, 1.5)
    expect(sim.drainEvents().some(v => v.e === 'radio' && v.from === sq.name && v.text === SECTOR_LINES.contact.replace('{s}', 'C1'))).toBe(true)
  })
  it('Fall back (the ↩ next to the squad cards) sends the squad running back to where it came in', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle'], 450, 200)
    sim.sectorOrder(sq, 'attack', C2)
    sim.issue(sq, 'fallback', 0, 0)
    expect(sq.order.x).toBeCloseTo(sq.home.x, -1); expect(sq.order.y).toBeCloseTo(sq.home.y, -1)
    expect(sq.order.sector).toBeNull()
    expect(sim.activity(sq)).toBe('fallback')
  })
})

describe('Crowds', () => {
  it(`a man who can't get to his spot (a tank parked on it) settles where he is after ${STATS.jam.skip} s instead of shoving forever`, () => {
    const sim = arena()
    const man = place(sim, 'khaki', ['rifle'], 340, 300).members[0]
    place(sim, 'khaki', ['tank'], 400, 300)
    run(sim, 0.5)
    const spot = { x: man.x + STATS.jam.near - 3, y: 300 } // close, but under the tank
    man.path = [spot]; man.pi = 0; man.spot = spot
    run(sim, STATS.jam.skip + 2)
    expect(man.path).toBeNull()
  })
  it('two men standing exactly on top of each other get pushed apart', () => {
    const sim = arena()
    const [a, b] = place(sim, 'khaki', ['rifle', 'rifle'], 400, 300, 0).members
    run(sim, 1)
    expect(dist(a, b)).toBeGreaterThan(6)
  })
})

describe('Spot orders: press a spot, drag', () => {
  it(`a squad goes to the spot, and the circle is the drag's length, between ${STATS.spot.minRadius} and ${STATS.spot.maxRadius} px`, () => {
    const sim = arena(), sq = place(sim, 'khaki', ['rifle', 'rifle'], 450, 560)
    sim.spotOrder(sq, 450, 300, 5, 0, true)
    expect(sq.order.sector?.spot).toMatchObject({ x: 450, y: 300, r: STATS.spot.minRadius })
    sim.spotOrder(sq, 450, 300, 9999, 0, true)
    expect(sq.order.sector?.spot?.r).toBe(STATS.spot.maxRadius)
    sim.spotOrder(sq, 450, 300, 150, 0, true)
    expect(sq.order.sector?.spot?.r).toBe(150)
    run(sim, 40)
    for (const m of sq.members) expect(dist(m, { x: 450, y: 300 })).toBeLessThanOrEqual(150)
  })
  it('once there, the men face the way the drag pointed', () => {
    const sim = arena(), sq = place(sim, 'khaki', ['rifle', 'rifle'], 450, 400)
    sim.spotOrder(sq, 450, 300, 80, 0, true)
    run(sim, 30)
    for (const m of sq.members) expect(Math.abs(angleDiff(m.face, 0))).toBeLessThan(0.1)
  })
  it('with no drag they face the nearest enemy they know of, else the way they walked', () => {
    const sim = arena(), sq = place(sim, 'khaki', ['rifle'], 450, 560)
    sim.spotOrder(sq, 450, 300, 5, undefined, true)
    expect(sq.order.sector?.spot?.face).toBeCloseTo(-Math.PI / 2, 6)
  })
  it('a squad hunts known enemies inside the circle and ignores the walk-by beyond it', () => {
    const sim = arena(), sq = place(sim, 'khaki', ['rifle', 'rifle'], 450, 560)
    sim.spotOrder(sq, 450, 300, 100, -Math.PI / 2, true)
    expect(sim.inSec(sq.order.sector!, { x: 450, y: 220 })).toBe(true)
    expect(sim.inSec(sq.order.sector!, { x: 450, y: 150 })).toBe(false)
  })
  it('the sector holding the spot is its name on the radio', () => {
    const sim = arena(), sq = place(sim, 'khaki', ['rifle'], 450, 560)
    sim.spotOrder(sq, 520, 300, 80, 0)
    expect(sim.drainEvents().some(v => v.e === 'radio' && /C2/.test(v.text))).toBe(true)
  })
  it('men never dig in: sitting still changes nothing', () => {
    const sim = arena(), m = place(sim, 'khaki', ['rifle'], 450, 300).members[0]
    run(sim, 60)
    sim.damage(m, 50, 'melt', null)
    expect(m.hp).toBeCloseTo(STATS.units.rifle.hp - 50, 6)
  })
})

describe('Support powers', () => {
  it(`artillery costs ${STATS.powers.arty.cost} command points and lands after a short warning`, () => {
    const sim = arena(); sim.cp = 10
    expect(sim.callPower('arty', { x: 450, y: 200 })).toBe(true)
    expect(sim.cp).toBe(10 - STATS.powers.arty.cost)
    expect(sim.shells.length).toBe(STATS.powers.arty.shells)
  })
  it('you cannot call a command-point power you cannot afford', () => {
    const sim = arena(); sim.cp = 0
    expect(sim.callPower('air', { x: 450, y: 200 })).toBe(false)
  })
  it('your own shells and rockets only hurt the enemy', () => {
    const sim = arena()
    const mine = place(sim, 'khaki', ['rifle'], 450, 300).members[0]
    const theirs = place(sim, 'olive', ['rifle'], 455, 305).members[0]
    sim.explode(450, 305, 44, 130, { k: 'arty', kills: 0, left: 1 }, 0.5, 'khaki')
    expect(mine.alive).toBe(true)
    expect(theirs.alive).toBe(false)
    expect(sim.stats.ff).toBe(0)
  })
  it('with friendly fire turned on, explosions hurt your own men too', () => {
    STATS.friendlyFire = true
    try {
      const sim = arena()
      const mine = place(sim, 'khaki', ['rifle'], 450, 300).members[0]
      sim.explode(450, 305, 44, 130, { k: 'arty', kills: 0, left: 1 }, 0.5, 'khaki')
      expect(mine.alive).toBe(false)
      expect(sim.stats.ff).toBe(1)
    } finally { STATS.friendlyFire = false }
  })
  it(`a supply drop gets every special ready ${STATS.powers.supply.specialCooldownCut} s sooner`, () => {
    const sim = arena()
    sim.callSpecial('mg'); sim.specials.mg.readyAt = 60; const before = sim.specials.mg.readyAt // a long wait, so the cut shows in full
    sim.powerReadyAt.supply = 0
    sim.callPower('supply', { x: 450, y: 300 }); run(sim, 3)
    expect(sim.specials.mg.readyAt).toBeCloseTo(before - STATS.powers.supply.specialCooldownCut, 5)
  })
  /** Every bomb (air) or fire (napalm) a run drops, once it has flown through. */
  const runDrops = (sim: Sim, k: 'air' | 'napalm', p: { x: number; y: number }, to?: { x: number; y: number }) => {
    sim.cp = 15; sim.callPower(k, p, to)
    const seen = new Set<any>(); for (let i = 0; i < 400; i++) { sim.tick(); for (const sh of sim.shells) seen.add(sh) }
    return [...seen] as { x: number; y: number }[]
  }
  for (const k of ['air', 'napalm'] as const) {
    const what = k === 'air' ? 'the airstrike' : 'the napalm run'
    it(`aim ${what} by pressing the spot and sliding the way the plane should fly: the line of drops runs that way`, () => {
      const drops = runDrops(arena(), k, { x: 450, y: 300 }, { x: 600, y: 300 }) // slide right: fly east
      const side = k === 'air' ? STATS.powers.air.scatter : 10
      for (const d of drops) expect(Math.abs(d.y - 300)).toBeLessThanOrEqual(side + 0.001)
      const xs = drops.map(d => d.x)
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(100)
    })
    it(`${what} drops in flight order, the first one nearest where the plane came from`, () => {
      const drops = runDrops(arena(), k, { x: 450, y: 300 }, { x: 300, y: 300 }) // slide left: fly west
      for (let i = 1; i < drops.length; i++) expect(drops[i].x).toBeLessThan(drops[i - 1].x)
    })
    it(`a plain tap (or a slide under ${AIM_MIN} px) sends ${what} up from the south, like before`, () => {
      const sim = arena(); sim.cp = 15
      sim.callPower(k, { x: 450, y: 300 }, { x: 455, y: 300 })
      const pl = sim.planes[0]
      expect(pl.vx).toBe(0); expect(pl.vy).toBe(-1); expect(pl.y).toBeGreaterThan(sim.H)
    })
  }
  it('HQ says which way the bomber comes in from', () => {
    const sim = arena(); sim.cp = 15
    sim.callPower('air', { x: 450, y: 300 }, { x: 450, y: 100 }) // fly north = from the south
    sim.cp = 15; sim.powerReadyAt.air = 0
    sim.callPower('air', { x: 450, y: 300 }, { x: 200, y: 300 }) // fly west = from the east
    const said = sim.drainEvents().filter(e => e.e === 'radio').map(e => (e as any).text as string)
    expect(said.some(t => t.includes('from the south'))).toBe(true)
    expect(said.some(t => t.includes('from the east'))).toBe(true)
  })
  it('the plane starts off the map whichever way it flies, and is gone once it has flown out the other side', () => {
    for (const to of [{ x: 900, y: 300 }, { x: 0, y: 300 }, { x: 450, y: 900 }, { x: 0, y: 0 }]) {
      const sim = arena(); sim.cp = 15; sim.callPower('air', { x: 450, y: 300 }, to)
      const pl = sim.planes[0]
      expect(pl.x < 0 || pl.y < 0 || pl.x > sim.W || pl.y > sim.H).toBe(true)
      run(sim, 6); expect(sim.planes.length).toBe(0)
    }
  })
})

describe('Report card', () => {
  it('Thrift counts only special units lost', () => {
    const sim = arena({ rifles: true })
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    sim.end('win')
    expect(reportData(sim).medals.find(m => m.id === 'thrift')!.rank).toBe(3)
    const sim2 = arena()
    for (let i = 0; i < 6; i++) { sim2.specials.mg.readyAt = 0; sim2.reserves = 99; sim2.slots.push({ id: 'mg', start: false }); const q = sim2.callSpecial('mg')!; for (const m of q.members) sim2.kill(m, 'melt') }
    sim2.end('win')
    expect(reportData(sim2).medals.find(m => m.id === 'thrift')!.rank).toBe(0)
  })
  it('Grunt work: winning with riflemen only, never calling a special, earns its own commendation', () => {
    const grunt = (sim: ReturnType<typeof arena>) => { sim.mission.ribbons = ['grunt']; return reportData(sim).ribbons[0].on }
    const a = arena({ rifles: true }); a.end('win'); expect(grunt(a)).toBe(true)
    const b = arena(); b.specials.mg.readyAt = 0; b.callSpecial('mg'); b.end('win'); expect(grunt(b)).toBe(false)
  })
})

describe('Whole games', () => {
  it('the same seed plays out exactly the same way', () => {
    const a = runBotGame(sandbox, 42, 'commander', 240), b = runBotGame(sandbox, 42, 'commander', 240)
    expect(a).toEqual(b)
  })
  // Whether a mission is easy or hard to win is balance, not a rule: the balance report and the
  // map lab's badges measure it, so tuning in a lab never fails a test here.
  it('a bot that plays the triangle plays Operation Sandbox (on the test range) through to a win or a loss', () => {
    expect(['win', 'lose']).toContain(runBotGame(sandbox, 1000, 'commander').result)
  })
  // A riflemen-only win is a bonus, not a rule (Matt, 2026-12-05), and how the grunt bot does next
  // to the triangle bot is balance: the balance report keeps both as gauges, not as tests.
})

describe('Reserves: reinforcements arrive on their own', () => {
  it(`a map starts with ${STATS.reserves.start} reserves unless it sets its own`, () => {
    expect(arena().reserves).toBe(STATS.reserves.start)
    expect(arena({ reserves: 7 }).reserves).toBe(7)
  })
  it('squads marked "starts on the field" are there at the beginning, for free; the others are not', () => {
    const sim = arena({ roster: [{ id: 'rifles', start: true }, { id: 'mg', start: true }, { id: 'tank' }] })
    expect(sim.squadsOnField()).toBe(2)
    expect(sim.specialsOnField('mg')).toBe(1)
    expect(sim.reserves).toBe(STATS.reserves.start)
  })
  it(`a squad that does not start arrives by itself once its wait is over, ${STATS.reserves.gap} s apart, and pays its cost`, () => {
    const sim = arena({ auto: true, roster: [{ id: 'mg' }, { id: 'bazooka' }] })
    run(sim, STATS.specials.mg.firstReady + 1)
    expect(sim.specialsOnField('mg')).toBe(1)
    expect(sim.specialsOnField('bazooka')).toBe(0)
    run(sim, STATS.specials.bazooka.firstReady - STATS.specials.mg.firstReady + STATS.reserves.gap)
    expect(sim.specialsOnField('bazooka')).toBe(1)
    expect(sim.reserves).toBe(STATS.reserves.start - STATS.specials.mg.cost - STATS.specials.bazooka.cost)
  })
  it('a lost squad is replaced by one of its kind, after its wait, while the reserves last', () => {
    const sim = arena({ auto: true, roster: [{ id: 'mg', start: true }] })
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    expect(sim.specialsOnField('mg')).toBe(0)
    run(sim, STATS.specials.mg.cooldown + STATS.reserves.gap + 1)
    expect(sim.specialsOnField('mg')).toBe(1)
    expect(sim.reserves).toBe(STATS.reserves.start - STATS.specials.mg.cost)
  })
  it('a special that falls back home alive hands its cost back to the reserves', () => {
    const sim = arena({ reserves: 50 })
    sim.specials.mg.readyAt = 0
    const sq = sim.callSpecial('mg')!
    const paid = sim.reserves
    sim.issue(sq, 'fallback', 0, 0)
    run(sim, 30)
    expect(sim.reserves).toBe(paid + STATS.specials.mg.cost)
  })
  it('nobody left on the field and no reserves to pay for another squad: the mission is lost', () => {
    const sim = arena({ auto: true, reserves: STATS.riflemen.cost - 1, roster: [{ id: 'rifles', start: true }] })
    run(sim, 1)
    expect(sim.over).toBeNull()
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    run(sim, 2)
    expect(sim.over?.result).toBe('lose')
  })
  it('with reserves left, losing the whole field is not the end: the next squad comes', () => {
    const sim = arena({ auto: true, roster: [{ id: 'rifles', start: true }] })
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    run(sim, STATS.riflemen.cooldown + STATS.reserves.gap + 2)
    expect(sim.over).toBeNull()
    expect(sim.riflesOnField()).toBe(1)
  })
  it('you pick where they come in when you hold more than one command post: tap one', () => {
    const sim = arena({ auto: true, roster: [{ id: 'mg' }], points: [{ id: 'hill', name: 'Hill', x: 450, y: 100, r: 60, owner: 'khaki' }, { id: 'base', name: 'Trucks', x: 450, y: 550, r: 60, owner: 'khaki', base: true }] })
    sim.setArrivePost('hill')
    run(sim, STATS.specials.mg.firstReady + 1)
    expect(sim.squads.find(q => q.special === 'mg')!.members[0].y).toBeLessThan(200)
  })
})

describe('Reserves: what is on its way', () => {
  it('each empty place on the roster shows as incoming, with how long until it can come and why it is held back', () => {
    const sim = arena({ auto: true, reserves: STATS.specials.mg.cost, roster: [{ id: 'mg' }, { id: 'tank' }] })
    const inc = sim.incoming()
    expect(inc.map(x => x.label)).toEqual(['MG', 'Tank'])
    expect(inc[0].secs).toBe(Math.ceil(STATS.specials.mg.firstReady))
    expect(inc[1].blocked).toBe('reserves')
  })
  it('nothing is incoming once the roster is full', () => {
    expect(arena({ roster: [{ id: 'rifles', start: true }, { id: 'rifles', start: true }] }).incoming()).toEqual([])
  })
})
