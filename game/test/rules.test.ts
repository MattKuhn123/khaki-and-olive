// How Khaki & Olive works, one rule per test. Every number comes from src/data/stats.ts.
// Run `npm run rulebook` to turn these into RULEBOOK.md.
import { describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { sandbox } from '../src/missions/sandbox'
import { runBotGame } from '../src/bot/bot'
import { duelStats } from '../src/bot/duel'
import { reportData } from '../src/sim/report'
import { centroid, Sim } from '../src/sim/sim'
import { dist } from '../src/sim/geom'
import { arena, place, run } from './helpers'

describe('Riflemen: cheap, endless grunts', () => {
  it('nobody respawns: a fallen rifleman stays down', () => {
    const sim = arena({ rifles: true })
    const man = sim.squads[0].members[3]
    sim.kill(man, 'melt')
    run(sim, 60)
    expect(man.alive).toBe(false)
  })
  it(`riflemen never run out: a fresh squad of ${STATS.riflemen.squadSize} can be called every ${STATS.riflemen.cooldown} s, as often as you like`, () => {
    const sim = arena({ rifles: true })
    for (let round = 0; round < 5; round++) {
      for (const q of sim.squads) for (const m of q.members) sim.kill(m, 'melt')
      run(sim, STATS.riflemen.cooldown + 3)
      const sq = sim.callRifles()
      expect(sq).not.toBeNull()
      expect(sim.aliveOf(sq!).length).toBe(STATS.riflemen.squadSize)
    }
  })
  it('fresh rifle squads arrive at the command post nearest where you want them', () => {
    const sim = arena({ rifles: true, points: [{ id: 'hill', name: 'Hill', x: 450, y: 150, r: 60, owner: 'khaki' }] })
    run(sim, STATS.riflemen.firstReady + 0.1)
    const sq = sim.callRifles({ x: 450, y: 150 })!
    expect(sq.members[0].y).toBeLessThan(220)
  })
  it(`at most ${STATS.riflemen.cap} rifle squads can be on the field at once`, () => {
    const sim = arena({ rifles: true })
    let n = sim.riflesOnField()
    for (let i = 0; i < 6; i++) { sim.rifles.readyAt = 0; if (sim.callRifles()) n++ }
    expect(n).toBe(STATS.riflemen.cap)
    expect(sim.riflesReady()).toBe(false)
  })
  it('a wiped-out rifle squad is gone for good: its card disappears', () => {
    const sim = arena({ rifles: true })
    const alpha = sim.squads[0]
    for (const m of alpha.members) sim.kill(m, 'melt')
    run(sim, 5)
    expect(sim.squads.includes(alpha)).toBe(false)
  })
  it('losing riflemen does not count against Thrift', () => {
    const sim = arena({ rifles: true })
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    expect(sim.stats.riflesLost).toBe(STATS.riflemen.squadSize)
    expect(sim.stats.specialsLost).toBe(0)
  })
  it('riflemen lob grenades at a tank that gets close: grunts can kill armor, slowly', () => {
    const sim = arena()
    const tank = place(sim, 'olive', ['tank'], 450, 300).members[0]
    place(sim, 'khaki', ['rifle', 'rifle', 'rifle', 'rifle'], 410, 300 + STATS.grenade.range - 15)
    run(sim, 20)
    expect(tank.hp).toBeLessThan(tank.maxHp - STATS.grenade.damage)
  })
})

describe('Special units: called in from a command post', () => {
  it('each special comes from a small pool; once it is empty, no more can be called', () => {
    const sim = arena()
    const pool = STATS.specials.mg.pool
    for (let i = 0; i < pool; i++) { sim.specials.mg.readyAt = 0; expect(sim.callSpecial('mg')).not.toBeNull() }
    sim.specials.mg.readyAt = 0
    expect(sim.callSpecial('mg')).toBeNull()
  })
  it('after a call, that special is on cooldown', () => {
    const sim = arena()
    expect(sim.callSpecial('bazooka')).not.toBeNull()
    expect(sim.specialReady('bazooka')).toBe(false)
    run(sim, STATS.specials.bazooka.cooldown + 0.1)
    expect(sim.specialReady('bazooka')).toBe(true)
  })
  it('specials arrive at the command post nearest where you need them', () => {
    const sim = arena({ points: [{ id: 'hill', name: 'Hill', x: 450, y: 100, r: 60, owner: 'khaki' }, { id: 'base', name: 'Trucks', x: 450, y: 550, r: 60, owner: 'khaki', base: true }] })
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
  it('a bazooka team beats a tank most of the time, but not always', () => {
    const r = duelStats(['bazooka', 'bazooka'], ['tank'], SEEDS)
    expect(r.win).toBeGreaterThanOrEqual(0.6)
    expect(r.lose).toBeGreaterThan(0)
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
  it(`three men standing in an empty circle take it in about ${Math.round(200 / (3 * STATS.capture.ratePerMan))} s`, () => {
    const sim = arena({ points: [pt] })
    place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 300)
    run(sim, 200 / (3 * STATS.capture.ratePerMan) + 1)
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
    run(sim, 200 / (3 * STATS.capture.ratePerMan) + 1)
    expect(sim.cp - before).toBeGreaterThanOrEqual(STATS.commandPoints.perCapture)
  })
  it('Operation Sandbox is lost if olive overruns the khaki trucks', () => {
    const sim = new Sim(sandbox, { seed: 1, events: false })
    sim.point('rally').prog = -100; sim.point('rally').owner = 'olive'
    sim.tick()
    expect(sim.over?.result).toBe('lose')
  })
})

describe('Orders: one press, the squad works out the rest', () => {
  it('hold on the ground: the squad goes there and takes cover when it stops', () => {
    const sim = arena({ obstacles: [{ k: 'bags', x: 430, y: 250, w: 60, h: 10 }] })
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 420, 500)
    sim.command(sq, 450, 270)
    expect(sq.order.type).toBe('move')
    expect(sim.activity(sq)).toBe('moving')
    run(sim, 25)
    for (const m of sq.members) expect(Math.hypot(m.x - 450, m.y - 270)).toBeLessThan(110)
    expect(sim.activity(sq)).toBe('cover')
  })
  it(`a squad sitting quietly in cover lies low on its own: olive spots it x${STATS.orders.recon.conceal} as easily`, () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle'], 420, 450)
    sim.command(sq, 470, 440)
    expect(sim.watching(sq)).toBe(false)
    run(sim, 10)
    expect(sim.watching(sq)).toBe(true)
  })
  it('hold on an enemy objective: the men fight their way in and spread out inside the circle to capture it', () => {
    const sim = arena({ points: [{ id: 'hill', name: 'Hill', x: 450, y: 200, r: 70, owner: 'olive' }] })
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle', 'rifle'], 400, 520)
    sim.command(sq, 450, 200)
    expect(sq.order.type).toBe('attack')
    run(sim, 40)
    for (const m of sq.members) expect(Math.hypot(m.x - 450, m.y - 200)).toBeLessThan(70)
    expect(sim.point('hill').owner).toBe('khaki')
  })
  it('hold on an enemy in the open: riflemen charge it, and the whole squad shoots that one first', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 420, 450)
    const a = place(sim, 'olive', ['rifle'], 380, 310).members[0], b = place(sim, 'olive', ['rifle'], 470, 300).members[0]
    a.hp = b.hp = 1e9
    run(sim, 0.5)
    sim.command(sq, b.x, b.y, b)
    expect(sq.order.type).toBe('attack'); expect(sim.activity(sq)).toBe('attack')
    run(sim, 1)
    for (const m of sq.members) expect(m.target).toBe(b)
  })
  it('Aggressive riflemen facing an enemy dug in behind cover sneak round to a side where it has none', () => {
    // an olive rifleman behind sandbags facing south, khaki coming from the south
    const sim = arena({ obstacles: [{ k: 'bags', x: 420, y: 255, w: 60, h: 10 }] })
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 480); sq.posture = 'aggressive'
    const t = place(sim, 'olive', ['rifle'], 450, 245).members[0]; t.hp = 1e9
    run(sim, 0.5)
    sim.command(sq, t.x, t.y, t)
    expect(sq.order.type).toBe('flank'); expect(sim.activity(sq)).toBe('flank')
    const spot = { x: sq.order.x, y: sq.order.y }
    expect(sim.world.coverMult(spot, t, STATS.coverHard, STATS.coverScrub)).toBe(1)
    const a1 = Math.atan2(480 - t.y, 450 - t.x), a2 = Math.atan2(spot.y - t.y, spot.x - t.x)
    expect(Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)))).toBeGreaterThan(0.8)
  })
  it('flankers that reach the side switch to attacking the target', () => {
    const sim = arena({ obstacles: [{ k: 'bags', x: 420, y: 255, w: 60, h: 10 }] })
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 480); sq.posture = 'aggressive'
    const t = place(sim, 'olive', ['rifle'], 450, 245).members[0]; t.hp = 1e9
    for (const m of sq.members) m.hp = 1e9 // this test is about the route, not the fight
    run(sim, 0.5); sim.command(sq, t.x, t.y, t)
    let switched = false
    for (let i = 0; i < 40 && !switched; i++) { for (const m of sq.members) m.supp = 0; run(sim, 1); switched = sq.order.type === 'attack' && sq.order.target === t }
    expect(switched).toBe(true)
  })
  it(`hold on an enemy with machine gunners: they stay put and pin it (x${STATS.orders.suppress.suppression} suppression, even near misses count)`, () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['mg', 'rifle'], 420, 450)
    const t = place(sim, 'olive', ['rifle'], 450, 300).members[0]; t.hp = 1e9
    run(sim, 0.5)
    const before = sq.members.map(m => [m.x, m.y])
    sim.command(sq, t.x, t.y, t)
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
  it('when the enemy it was after dies, the squad digs in where it is', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle'], 420, 450)
    const t = place(sim, 'olive', ['rifle'], 450, 300).members[0]
    run(sim, 0.5); sim.command(sq, t.x, t.y, t)
    sim.damage(t, 1e9, 'melt', null)
    run(sim, 1)
    expect(sq.order.type).toBe('defend')
  })
  it('a squad whose men are mostly pinned shows as Pinned', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle'], 420, 450)
    sim.command(sq, 430, 440)
    for (const m of sq.members) m.supp = 1
    expect(sim.activity(sq)).toBe('pinned')
  })
  it('Fall back (the ↩ next to the posture switch) sends the squad running home to the trucks', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle'], 450, 200)
    sim.issue(sq, 'fallback', 0, 0)
    expect(sq.order.x).toBeCloseTo(sq.home.x, -1); expect(sq.order.y).toBeCloseTo(sq.home.y, -1)
    expect(sim.activity(sq)).toBe('fallback')
  })
})

describe('Crowds', () => {
  it(`a man who can't get to his spot (a tank parked on it) settles where he is after ${STATS.jam.skip} s instead of shoving forever`, () => {
    const sim = arena()
    const man = place(sim, 'khaki', ['rifle'], 340, 300).members[0]
    place(sim, 'khaki', ['tank'], 400, 300)
    run(sim, 0.5)
    man.path = [{ x: 400, y: 300 }]; man.pi = 0; man.spot = { x: 400, y: 300 }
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

describe('Postures: how far a squad goes after enemies on its own', () => {
  // an olive rifleman in plain view, well out of range of the khaki squad
  const setup = (posture: 'aggressive' | 'defensive' | 'hold') => {
    const sim = arena(); sim.revealUntil = 1e9
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 520); sq.posture = posture
    for (const m of sq.members) m.hp = 1e9
    const e = place(sim, 'olive', ['rifle'], 450, 190).members[0]; e.hp = 1e9
    const c0 = centroid(sq.members)
    return { sim, sq, e, c0 }
  }
  it(`every khaki squad starts ${STATS.postures.default}`, () => {
    const sim = arena()
    expect(place(sim, 'khaki', ['rifle'], 430, 520).posture).toBe(STATS.postures.default)
  })
  it(`Aggressive: goes after any enemy it knows of within ${STATS.postures.aggressive.chase}`, () => {
    const { sim, sq, e, c0 } = setup('aggressive')
    run(sim, 12)
    expect(dist(centroid(sq.members), e)).toBeLessThan(dist(c0, e) - 60)
  })
  it(`Defensive: ignores enemies more than ${STATS.postures.defensive.leash} from where it was sent`, () => {
    const { sim, sq, c0 } = setup('defensive')
    run(sim, 12)
    expect(dist(centroid(sq.members), c0)).toBeLessThan(30)
  })
  it('Defensive: once the fight is over, the men go back to their spots', () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle'], 430, 520); sq.posture = 'defensive'
    sim.command(sq, 440, 500); run(sim, 8)
    const m = sq.members[0], post = { ...m.post! }
    m.x += 70; m.path = null
    run(sim, 10)
    expect(dist(m, post)).toBeLessThan(25)
  })
  it('Hold ground: told to attack an enemy out of reach, the men stay where they are', () => {
    const { sim, sq, e } = setup('hold')
    const before = sq.members.map(m => ({ x: m.x, y: m.y }))
    sim.command(sq, e.x, e.y, e)
    expect(sim.activity(sq)).toBe('pin')
    run(sim, 10)
    sq.members.forEach((m, i) => expect(dist(m, before[i])).toBeLessThan(3))
  })
  it('an order on open ground is an attack move: Aggressive squads charge there, the others go steady and stop to fight', () => {
    const sim = arena()
    const a = place(sim, 'khaki', ['rifle'], 300, 520); a.posture = 'aggressive'
    const d = place(sim, 'khaki', ['rifle'], 600, 520)
    sim.command(a, 300, 300); sim.command(d, 600, 300)
    expect(a.order.type).toBe('attack'); expect(d.order.type).toBe('move')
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
    sim.callSpecial('mg'); const before = sim.specials.mg.readyAt
    sim.powerReadyAt.supply = 0
    sim.callPower('supply', { x: 450, y: 300 }); run(sim, 3)
    expect(sim.specials.mg.readyAt).toBeCloseTo(before - STATS.powers.supply.specialCooldownCut, 5)
  })
})

describe('Report card', () => {
  it('Thrift counts only special units lost', () => {
    const sim = arena({ rifles: true })
    for (const m of sim.squads[0].members) sim.kill(m, 'melt')
    sim.end('win')
    expect(reportData(sim).medals.find(m => m.id === 'thrift')!.rank).toBe(3)
    const sim2 = arena()
    for (let i = 0; i < 6; i++) { sim2.specials.mg.readyAt = 0; sim2.specials.mg.left = 9; const q = sim2.callSpecial('mg')!; for (const m of q.members) sim2.kill(m, 'melt') }
    sim2.end('win')
    expect(reportData(sim2).medals.find(m => m.id === 'thrift')!.rank).toBe(0)
  })
})

describe('Whole games', () => {
  it('the same seed plays out exactly the same way', () => {
    const a = runBotGame(sandbox, 42, 'commander', 240), b = runBotGame(sandbox, 42, 'commander', 240)
    expect(a).toEqual(b)
  })
  it('a bot that plays the triangle can win Operation Sandbox', () => {
    expect(runBotGame(sandbox, 1000, 'commander').result).toBe('win')
  })
  it('grunt spam is allowed: a riflemen-only bot can win, but it is slower and bloodier', () => {
    const g = [1001, 1003].map(seed => runBotGame(sandbox, seed, 'grunts')).find(r => r.result === 'win')!, c = runBotGame(sandbox, 1000, 'commander')
    expect(g).toBeDefined()
    expect(g.time).toBeGreaterThan(c.time)
    expect(g.riflesLost).toBeGreaterThan(c.riflesLost)
  })
})
