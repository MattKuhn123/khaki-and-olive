// The rest of the rulebook: what each number in src/data/stats.ts does. Table rules
// (STATS.units[k].hp and the like) check every row of the table at once.
import { describe, expect, it } from 'vitest'
import { STATS, type OrderType, type PowerId, type SpecialId, type UnitKind, type WeaponId } from '../src/data/stats'
import { RANGE, rangeSandbox as sandbox } from './test-range'
import { AIM_MIN, Sim } from '../src/sim/sim'
import { dist } from '../src/sim/geom'
import type { Unit } from '../src/sim/types'
import { arena, place, run } from './helpers'
import { Bot, type BotStyle } from '../src/bot/bot'
import { fairReserves, inTargetLength, measuredTier } from '../src/sim/difficulty'
import { sectorName } from '../src/sim/sectors'

const KINDS = Object.keys(STATS.units) as UnitKind[]
const WEAPONS = Object.keys(STATS.weapons) as WeaponId[]
// the first unit that carries each weapon
const CARRIER: Record<WeaponId, UnitKind> = Object.fromEntries(WEAPONS.map(w => [w, KINDS.find(k => STATS.units[k].weapon === w)!]))
const S = (sim: Sim) => sim as any
/** Make the dice roll `first` values in order, then `rest` forever. */
function dice(sim: Sim, first: number[], rest = 0.5) { const q = [...first]; S(sim).rng = () => (q.length ? q.shift()! : rest) }
const lost = (u: Unit) => u.maxHp - u.hp
const big = (u: Unit) => { u.hp = u.maxHp = 1e9; return u }
const table = (rows: string[], f: (k: any) => string | number) => rows.map(k => `${k} ${f(k)}`).join(', ')

describe('Soldiers and vehicles', () => {
  it(`health: ${table(KINDS, k => STATS.units[k as UnitKind].hp)}`, () => {
    const sim = arena()
    for (const k of KINDS) expect(place(sim, 'khaki', [k], 450, 300).members[0].maxHp).toBe(STATS.units[k].hp)
  })
  it(`speed in px per second (men walk x${STATS.orders.move.speed} of it on a Move): ${table(KINDS, k => STATS.units[k as UnitKind].speed)}`, () => {
    for (const k of KINDS) {
      const sim = arena()
      const u = place(sim, 'khaki', [k], 450, 560).members[0]
      sim.issue(u.squad, 'move', 450, 60, true)
      const y0 = u.y; run(sim, 3)
      const want = STATS.units[k].speed * (u.armored ? 1 : STATS.orders.move.speed) * 3
      expect(y0 - u.y).toBeGreaterThan(want * 0.85); expect(y0 - u.y).toBeLessThan(want * 1.02)
    }
  })
  it(`sight: an enemy standing still is spotted at x${STATS.spotting.still} of it: ${table(KINDS, k => STATS.units[k as UnitKind].sight)}`, () => {
    for (const k of KINDS) for (const [gap, seen] of [[-6, true], [6, false]] as const) {
      const sim = arena()
      const viewer = place(sim, 'khaki', [k], 450, 560).members[0];
      const d = STATS.units[k].sight * STATS.spotting.still + gap
      const e = place(sim, 'olive', ['rifle'], 450, 560 - d).members[0]
      run(sim, 0.25)
      expect(sim.visK.has(e), `${k} at ${d}`).toBe(seen)
    }
  })
  it(`profile: how easy each one is to hit (machine gunners lie prone): ${table(KINDS, k => STATS.units[k as UnitKind].profile)}`, () => {
    const sim = arena()
    const s = place(sim, 'khaki', ['rifle'], 450, 500).members[0]
    for (const k of KINDS) {
      const t = place(sim, 'olive', [k], 450, 300).members[0]
      expect(S(sim).hitChance(s, t, 0)).toBeCloseTo(STATS.weapons.rifle.accuracy! * STATS.units[k].profile, 6)
    }
  })
  it(`size: nobody stands closer than their two sizes added up (${table(KINDS, k => STATS.units[k as UnitKind].size)})`, () => {
    for (const [a, b] of [['rifle', 'rifle'], ['rifle', 'tank'], ['tank', 'tank'], ['mg', 'flame'], ['bazooka', 'bazooka']] as [UnitKind, UnitKind][]) {
      const sim = arena()
      const u = place(sim, 'khaki', [a], 450, 300).members[0], v = place(sim, 'khaki', [b], 452, 300).members[0]
      run(sim, 1.5)
      const md = STATS.units[a].size + STATS.units[b].size
      expect(dist(u, v)).toBeGreaterThan(md * 0.9); expect(dist(u, v)).toBeLessThan(md + 2)
    }
  })
})

describe('Weapons', () => {
  it(`range: each weapon fires at an enemy just inside it, not just outside (${table(WEAPONS, w => STATS.weapons[w as WeaponId].range)})`, () => {
    for (const w of WEAPONS) for (const [gap, fires] of [[-6, true], [15, false]] as const) {
      const sim = arena(); sim.revealUntil = 1e9
      const s = place(sim, 'khaki', [CARRIER[w]], 450, 560).members[0]; s.cool = 0
      const d = STATS.weapons[w].range + gap
      big(place(sim, 'olive', ['rifle'], 450, 560 - d).members[0])
      run(sim, fires ? 0.6 : 0.3)
      expect(s.lastFired > 0, `${w} at ${d}`).toBe(fires)
    }
  })
  it(`cooldown: seconds between shots, give or take a little (${table(WEAPONS, w => STATS.weapons[w as WeaponId].cooldown)})`, () => {
    for (const w of WEAPONS) {
      const sim = arena()
      const s = place(sim, 'khaki', [CARRIER[w]], 450, 360).members[0], t = big(place(sim, 'olive', ['rifle'], 450, 300).members[0])
      let n = 0
      do { S(sim).shoot(s, t); n++ } while (s.burstLeft > 0)
      const W = STATS.weapons[w]
      expect(s.cool).toBeGreaterThanOrEqual(W.cooldown * 0.8 - 1e-9); expect(s.cool).toBeLessThanOrEqual(W.cooldown * 1.25 + 1e-9)
      expect(n).toBe(STATS.weapons[w].burst ?? 1)
    }
  })
  it(`a machine gun fires bursts of ${STATS.weapons.mg.burst} rounds, ${STATS.weapons.mg.burstGap} s apart`, () => {
    const sim = arena()
    const s = place(sim, 'khaki', ['mg'], 450, 360).members[0], t = big(place(sim, 'olive', ['rifle'], 450, 300).members[0])
    for (let i = 1; i < STATS.weapons.mg.burst!; i++) { S(sim).shoot(s, t); expect(s.cool).toBe(STATS.weapons.mg.burstGap) }
    S(sim).shoot(s, t); expect(s.cool).toBeGreaterThan(1)
  })
  it(`accuracy and falloff: the hit chance is accuracy up close and drops by falloff at max range (${table(WEAPONS.filter(w => STATS.weapons[w].accuracy), w => `${STATS.weapons[w as WeaponId].accuracy} / ${STATS.weapons[w as WeaponId].falloff}`)})`, () => {
    const sim = arena()
    const tank = place(sim, 'olive', ['tank'], 450, 200).members[0]
    for (const w of WEAPONS) {
      if (STATS.weapons[w].accuracy === undefined) continue
      const s = place(sim, 'khaki', [CARRIER[w]], 450, 450).members[0]
      const size = STATS.units.tank.profile // how easy the tank is to hit scales both alike
      expect(S(sim).hitChance(s, tank, 0)).toBeCloseTo(STATS.weapons[w].accuracy! * size, 6)
      expect(S(sim).hitChance(s, tank, STATS.weapons[w].range)).toBeCloseTo(STATS.weapons[w].accuracy! * (1 - STATS.weapons[w].falloff!) * size, 6)
    }
  })
  it('the flamethrower never misses: everything in its cone burns', () => {
    expect(STATS.weapons.flame.accuracy).toBeUndefined()
    const sim = arena()
    const f = place(sim, 'khaki', ['flame'], 450, 400).members[0]
    const men = [big(place(sim, 'olive', ['rifle'], 450, 340).members[0]), big(place(sim, 'olive', ['rifle'], 465, 330).members[0])]
    for (let i = 0; i < 20; i++) { S(sim).shoot(f, men[0]); for (const m of men) { expect(lost(m)).toBeGreaterThan(0) } }
  })
  it(`a bullet or flame hit does its damage to a man, and x vsArmor to a tank (${table(['rifle', 'mg', 'flame'], w => `${STATS.weapons[w as WeaponId].damage} / x${STATS.weapons[w as WeaponId].vsArmor}`)})`, () => {
    for (const w of ['rifle', 'mg', 'flame'] as WeaponId[]) for (const k of ['rifle', 'tank'] as UnitKind[]) {
      const sim = arena()
      const s = place(sim, 'khaki', [CARRIER[w]], 450, 360).members[0], t = big(place(sim, 'olive', [k], 450, 330).members[0])
      dice(sim, w === 'flame' ? [] : [0]) // a hit (flames never miss), and a middling damage roll
      S(sim).shoot(s, t)
      expect(lost(t), `${w} on ${k}`).toBeCloseTo(STATS.weapons[w].damage * (k === 'tank' ? STATS.weapons[w].vsArmor : 1), 6)
    }
  })
  it(`a bazooka rocket that hits does ${STATS.weapons.bazooka.damage} damage (x${STATS.weapons.bazooka.vsArmor} to a tank), and its blast hurts everyone within ${STATS.weapons.bazooka.splash} px (up to ${STATS.weapons.bazooka.splashDamage} more)`, () => {
    const sim = arena()
    const s = place(sim, 'khaki', ['bazooka'], 450, 500).members[0], t = big(place(sim, 'olive', ['tank'], 450, 300).members[0])
    const near = big(place(sim, 'olive', ['rifle'], 450 + STATS.weapons.bazooka.splash! - 6, 300 + 30).members[0])
    near.x = 450 + STATS.weapons.bazooka.splash! - 6; near.y = 300
    const far = big(place(sim, 'olive', ['rifle'], 450 - STATS.weapons.bazooka.splash! - 6, 300).members[0])
    dice(sim, [0]); S(sim).shoot(s, t)
    s.cool = 99; t.cool = 99
    for (let i = 0; i < 120 && sim.rockets.length; i++) { near.x = 450 + STATS.weapons.bazooka.splash! - 6; near.y = 300; t.x = 450; t.y = 300; sim.tick() } // both held still, however hard they shove
    const direct = STATS.weapons.bazooka.damage * STATS.weapons.bazooka.vsArmor
    expect(lost(t)).toBeGreaterThanOrEqual(direct); expect(lost(t)).toBeLessThan(direct + STATS.weapons.bazooka.splashDamage!)
    expect(lost(near)).toBeGreaterThan(0); expect(lost(far)).toBe(0)
  })
  it(`a bazooka rocket flies at ${STATS.rocketSpeed} px per second`, () => {
    const sim = arena()
    const s = place(sim, 'khaki', ['bazooka'], 450, 500).members[0], t = place(sim, 'olive', ['tank'], 450, 270).members[0]
    dice(sim, [0]); S(sim).shoot(s, t)
    const r = sim.rockets[0]
    expect(r.land - r.t0).toBeCloseTo(230 / STATS.rocketSpeed, 6)
  })
  it(`a tank shell bursts where it lands: up to ${STATS.weapons.cannon.splashDamage} damage within ${STATS.weapons.cannon.splash} px. A direct hit on another tank adds ${STATS.weapons.cannon.damage} x${STATS.weapons.cannon.vsArmor}`, () => {
    const sim = arena()
    const s = place(sim, 'khaki', ['tank'], 450, 500).members[0], man = big(place(sim, 'olive', ['rifle'], 300, 300).members[0])
    const inBlast = big(place(sim, 'olive', ['rifle'], 300 + STATS.weapons.cannon.splash! - 6, 300).members[0])
    const outside = big(place(sim, 'olive', ['rifle'], 300 - STATS.weapons.cannon.splash! - 4, 300).members[0])
    dice(sim, [0]); S(sim).shoot(s, man)
    expect(lost(man)).toBeGreaterThanOrEqual(STATS.weapons.cannon.splashDamage!)
    expect(lost(inBlast)).toBeGreaterThan(0); expect(lost(outside)).toBe(0)
    const tank = big(place(sim, 'olive', ['tank'], 600, 300).members[0])
    dice(sim, [0]); S(sim).shoot(s, tank)
    expect(lost(tank)).toBeGreaterThan(STATS.weapons.cannon.damage * STATS.weapons.cannon.vsArmor)
  })
  it(`a light tank's gun bursts smaller: up to ${STATS.weapons.lcannon.splashDamage} damage within ${STATS.weapons.lcannon.splash} px (a tank's: ${STATS.weapons.cannon.splashDamage} within ${STATS.weapons.cannon.splash})`, () => {
    const sim = arena()
    const s = place(sim, 'olive', ['ltank'], 450, 500).members[0], man = big(place(sim, 'khaki', ['rifle'], 300, 300).members[0])
    const inBlast = big(place(sim, 'khaki', ['rifle'], 300 + STATS.weapons.lcannon.splash! - 6, 300).members[0])
    const outside = big(place(sim, 'khaki', ['rifle'], 300 - STATS.weapons.lcannon.splash! - 4, 300).members[0])
    dice(sim, [0]); S(sim).shoot(s, man)
    expect(lost(man)).toBeGreaterThanOrEqual(STATS.weapons.lcannon.splashDamage!)
    expect(lost(inBlast)).toBeGreaterThan(0); expect(lost(outside)).toBe(0)
    expect(STATS.weapons.lcannon.splash!).toBeLessThan(STATS.weapons.cannon.splash!)
    expect(STATS.weapons.lcannon.splashDamage!).toBeLessThan(STATS.weapons.cannon.splashDamage!)
  })
  it(`suppress: how much one hit pins the target (${table(WEAPONS.filter(w => STATS.weapons[w].suppress), w => STATS.weapons[w as WeaponId].suppress!)})`, () => {
    for (const w of WEAPONS) {
      if (!STATS.weapons[w].suppress) continue
      const sim = arena()
      const s = place(sim, 'khaki', [CARRIER[w]], 450, 360).members[0], t = big(place(sim, 'olive', ['rifle'], 450, 330).members[0])
      dice(sim, [0]); S(sim).shoot(s, t)
      expect(t.supp, w).toBeCloseTo(STATS.weapons[w].suppress!, 6)
    }
  })
  it(`setup: ${WEAPONS.filter(w => STATS.weapons[w].setup).join(' and ')} stop to fire, even on Attack; the others shoot on the move`, () => {
    for (const w of ['rifle', 'mg', 'bazooka', 'flame'] as WeaponId[]) {
      const sim = arena(); sim.revealUntil = 1e9
      const s = place(sim, 'khaki', [CARRIER[w]], 450, 500).members[0]
      big(place(sim, 'olive', ['rifle'], 510, 470).members[0])
      sim.issue(s.squad, 'attack', 450, 100, true)
      run(sim, 0.3); const y0 = s.y; run(sim, 1)
      expect(y0 - s.y > 8, w).toBe(!STATS.weapons[w].setup)
    }
  })
  it(`the flame cone is ${STATS.flameCone} radians either side of where the flamer aims`, () => {
    const sim = arena()
    const f = place(sim, 'khaki', ['flame'], 450, 400).members[0], t = big(place(sim, 'olive', ['rifle'], 450, 340).members[0])
    const at = (a: number) => big(place(sim, 'olive', ['rifle'], 450 + Math.sin(a) * 60, 400 - Math.cos(a) * 60).members[0])
    const inside = at(STATS.flameCone - 0.08), outside = at(-(STATS.flameCone + 0.1))
    S(sim).shoot(f, t)
    expect(lost(inside)).toBeGreaterThan(0); expect(lost(outside)).toBe(0)
  })
  it(`riflemen near a tank lob a grenade every ${STATS.grenade.cooldown} s or so; ${STATS.grenade.chance * 100}% land on it`, () => {
    const sim = arena()
    const tank = big(place(sim, 'olive', ['tank'], 450, 300).members[0])
    const man = big(place(sim, 'khaki', ['rifle'], 450, 340).members[0])
    let n = 0, hits = 0
    for (let i = 0; i < 300; i++) {
      run(sim, 1); tank.cool = man.cool = 1e9
      for (const e of sim.drainEvents()) if (e.e === 'sfx' && e.kind === 'grenade') { n++; if (e.x === tank.x && e.y === tank.y) hits++ }
    }
    expect(n).toBeGreaterThan((300 / STATS.grenade.cooldown) * 0.75); expect(n).toBeLessThan((300 / STATS.grenade.cooldown) * 1.25)
    expect(Math.abs(hits / n - STATS.grenade.chance)).toBeLessThan(0.2)
  })
  it(`only units with grenades throw them: ${table(KINDS, k => STATS.units[k as UnitKind].grenades ? 'yes' : 'no')}`, () => {
    for (const k of KINDS.filter(k => STATS.units[k].armor === 'soft')) {
      const sim = arena()
      const tank = big(place(sim, 'olive', ['tank'], 450, 300).members[0])
      const man = big(place(sim, 'khaki', [k], 450, 340).members[0])
      let n = 0
      for (let i = 0; i < 60; i++) { run(sim, 1); tank.cool = man.cool = 1e9; for (const e of sim.drainEvents()) if (e.e === 'sfx' && e.kind === 'grenade') n++ }
      expect(n > 0, k).toBe(!!STATS.units[k].grenades)
    }
  })
})

describe('Combat rules', () => {
  const pair = () => {
    const sim = arena()
    return { sim, s: place(sim, 'khaki', ['rifle'], 450, 450).members[0], t: place(sim, 'olive', ['rifle'], 450, 300).members[0] }
  }
  it(`shooting while walking: hit chance x${STATS.movingShooter}`, () => {
    const { sim, s, t } = pair(), p = S(sim).hitChance(s, t, 150)
    s.moving = true
    expect(S(sim).hitChance(s, t, 150) / p).toBeCloseTo(STATS.movingShooter, 6)
  })
  it(`shooting at someone walking: hit chance x${STATS.movingTarget}`, () => {
    const { sim, s, t } = pair(), p = S(sim).hitChance(s, t, 150)
    t.moving = true
    expect(S(sim).hitChance(s, t, 150) / p).toBeCloseTo(STATS.movingTarget, 6)
  })
  it(`a fully suppressed shooter's hit chance drops by ${STATS.suppressedAccuracy * 100}%`, () => {
    const { sim, s, t } = pair(), p = S(sim).hitChance(s, t, 150)
    s.supp = 1
    expect(S(sim).hitChance(s, t, 150) / p).toBeCloseTo(1 - STATS.suppressedAccuracy, 6)
  })
  it(`suppression wears off at ${STATS.suppressionRecovery} per second`, () => {
    const { sim, s } = pair()
    s.supp = 1; sim.units = [s]
    run(sim, 1)
    expect(s.supp).toBeCloseTo(1 - STATS.suppressionRecovery, 1)
  })
  it(`a blast shoves men near it up to ${STATS.blastPush} px away`, () => {
    const sim = arena()
    const m = big(place(sim, 'khaki', ['rifle'], 450 + 44 * 1.2, 300).members[0]), x0 = m.x
    sim.explode(450, 300, 44, 10, null, 0.5, 'olive')
    expect(m.x - x0).toBeCloseTo(STATS.blastPush * (1 - 1.2 / 1.7), 6)
  })
  it(`a missed round flies on up to x${STATS.stray.reach} the weapon's range, hitting a man it passes ${STATS.stray.chance * 100}% of the time`, () => {
    const sim = arena()
    const shooter = place(sim, 'khaki', ['rifle'], 450, 560).members[0], target = place(sim, 'olive', ['rifle'], 450, 400).members[0]
    const reach = STATS.weapons.rifle.range * STATS.stray.reach
    const behind = place(sim, 'olive', ['rifle'], 450, 560 - reach + 12).members[0]
    let hits = 0
    for (let i = 0; i < 400; i++) if (sim.strayRound(shooter, target, 450, 390)?.u === behind) hits++
    expect(Math.abs(hits / 400 - STATS.stray.chance)).toBeLessThan(0.08)
    behind.y = 560 - reach - 12
    for (let i = 0; i < 100; i++) expect(sim.strayRound(shooter, target, 450, 390)).toBeNull()
  })
  it(`a pinned machine gunner or bazooka holds fire (pinned heavy weapons can't fire: ${STATS.pinnedHeavyHoldFire}); once the pinning wears off he shoots`, () => {
    const sim = arena()
    const b = place(sim, 'khaki', ['bazooka'], 450, 450).members[0]; place(sim, 'olive', ['rifle'], 450, 300)
    sim.units = sim.units.filter(u => u.side === 'khaki' || u.kind === 'rifle')
    let fired = 0
    for (let i = 0; i < 120; i++) { b.supp = 1; sim.tick(); fired += sim.rockets.length }
    expect(fired).toBe(0)
    for (let i = 0; i < 180 && !fired; i++) { b.supp = 0; sim.tick(); fired += sim.rockets.length }
    expect(fired).toBeGreaterThan(0)
  })
})

describe('Spotting: who sees whom', () => {
  const one = (kind: UnitKind = 'rifle', obstacles: any[] = []) => { const sim = arena({ obstacles }); return { sim, u: place(sim, 'olive', [kind], 450, 300).members[0] } }
  it(`standing still makes a man harder to see: x${STATS.spotting.still}`, () => {
    const { sim, u } = one()
    expect(S(sim).concealOf(u)).toBeCloseTo(STATS.spotting.still, 6)
    u.moving = true
    expect(S(sim).concealOf(u)).toBe(1)
  })
  it(`a man in scrub is seen x${STATS.spotting.scrub} as far`, () => {
    const { sim, u } = one('rifle', [{ k: 'scrub', x: 450, y: 300, r: 50 }])
    u.moving = true
    expect(S(sim).concealOf(u)).toBeCloseTo(STATS.spotting.scrub, 6)
  })
  it(`a man in smoke is seen x${STATS.spotting.smoke} as far`, () => {
    const { sim, u } = one(); u.moving = true
    sim.smokes.push({ x: 450, y: 300, R: 78, t0: -1, until: 99, seed: 1 })
    expect(S(sim).concealOf(u)).toBeCloseTo(STATS.spotting.smoke, 6)
  })
  it(`a khaki squad lying low in cover is seen x${STATS.spotting.lyingLow} as far`, () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle'], 450, 300); sim.sectorOrder(sq, 'defend', sim.sectorOf({ x: 455, y: 300 })); run(sim, 8)
    const u = sq.members[0]; u.moving = true
    expect(sim.watching(sq)).toBe(true)
    expect(S(sim).concealOf(u)).toBeCloseTo(STATS.spotting.lyingLow, 6)
  })
  it(`tanks are seen from x${STATS.spotting.tank} as far, wherever they are`, () => {
    const { sim, u } = one('tank', [{ k: 'scrub', x: 450, y: 300, r: 50 }])
    expect(S(sim).concealOf(u)).toBe(STATS.spotting.tank)
  })
  it('anyone who just fired is seen at full sight', () => {
    const { sim, u } = one('rifle', [{ k: 'scrub', x: 450, y: 300, r: 50 }])
    u.lastFired = sim.t
    expect(S(sim).concealOf(u)).toBe(1)
  })
})

describe('Orders: one press, the squad works out the rest', () => {
  const ORDERS = Object.keys(STATS.orders) as OrderType[]
  it(`walking pace by order, x the man's own speed: ${table(ORDERS, o => `x${STATS.orders[o as OrderType].speed}`)}`, () => {
    const sim = arena()
    const u = place(sim, 'khaki', ['rifle'], 450, 300).members[0]
    for (const o of ORDERS) { u.squad.order.type = o; expect(S(sim).speedOf(u)).toBeCloseTo(STATS.units.rifle.speed * STATS.orders[o].speed, 6) }
  })
  it('tanks drive at their own speed whatever the order', () => {
    const sim = arena()
    const u = place(sim, 'khaki', ['tank'], 450, 300).members[0]
    for (const o of ['move', 'attack', 'suppress'] as OrderType[]) { u.squad.order.type = o; expect(S(sim).speedOf(u)).toBe(STATS.units.tank.speed) }
  })
  it(`pinning fire comes ${STATS.orders.suppress.rate}x as often`, () => {
    const cool = (type: OrderType) => {
      const sim = arena(); dice(sim, [], 0.5)
      const s = place(sim, 'khaki', ['rifle'], 450, 360).members[0], t = big(place(sim, 'olive', ['rifle'], 450, 300).members[0])
      s.squad.order.type = type; S(sim).shoot(s, t); return s.cool
    }
    expect(cool('attack') / cool('suppress')).toBeCloseTo(STATS.orders.suppress.rate, 6)
  })
  it(`flankers pick a spot about x${STATS.orders.flank.distance} their range from the target (kept between 90 and 170 px)`, () => {
    const sim = arena({ obstacles: [{ k: 'bags', x: 420, y: 255, w: 60, h: 10 }] })
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 430, 480)
    const t = big(place(sim, 'olive', ['rifle'], 450, 245).members[0])
    run(sim, 0.5); sim.issue(sq, 'flank', t.x, t.y, false, t)
    const want = Math.min(170, Math.max(90, STATS.weapons.rifle.range * STATS.orders.flank.distance))
    expect(Math.abs(dist({ x: sq.order.x, y: sq.order.y }, t) - want)).toBeLessThan(15)
  })
  it(`flankers' routes count every spot the target can see as up to ${STATS.orders.flank.sightWeight} extra steps, so they sneak round behind cover`, () => {
    const sim = arena({ obstacles: [{ k: 'bld', x: 420, y: 200, w: 60, h: 30 }] })
    const W = sim.world, e = { x: 450, y: 300 }
    W.danger.fill(0); W.addSightDanger([e], STATS.orders.flank.sightWeight)
    const seen = W.danger[W.cellOf(450, 340)], hidden = W.danger[W.cellOf(450, 160)]
    expect(seen).toBeGreaterThan(STATS.orders.flank.sightWeight * 0.7); expect(seen).toBeLessThanOrEqual(STATS.orders.flank.sightWeight)
    expect(hidden).toBe(0)
  })
  it(`escorts spread out in a ring ${STATS.orders.escort.ring} px round the tank`, () => {
    const sim = arena()
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 300, 500)
    const tank = place(sim, 'khaki', ['tank'], 450, 300).members[0]
    sim.command(sq, tank.x, tank.y, tank)
    for (const m of sq.members) expect(dist(m.spot!, tank)).toBeCloseTo(STATS.orders.escort.ring, 0)
  })
})

describe('Crowds', () => {
  it(`a man held up within ${STATS.jam.near} px of a waypoint skips on to the next one`, () => {
    const sim = arena()
    const man = place(sim, 'khaki', ['rifle'], 360, 300).members[0]
    place(sim, 'khaki', ['tank'], 400, 300)
    run(sim, 0.5)
    const wp = { x: man.x + STATS.jam.near - 3, y: 300 } // just inside the distance, behind the tank
    man.path = [wp, { x: 600, y: 300 }]; man.pi = 0; man.spot = { x: 600, y: 300 }
    run(sim, 1 + STATS.jam.skip + 0.5)
    expect(man.pi).toBe(1); expect(man.path).not.toBeNull()
  })
  it(`a man who makes no headway towards a far spot (a wall in the way) settles where he is after ${STATS.jam.giveUp} s`, () => {
    const sim = arena({ obstacles: [{ k: 'bld', x: 400, y: 280, w: 100, h: 20 }] })
    const man = place(sim, 'khaki', ['rifle'], 450, 308).members[0]
    run(sim, 0.5)
    man.path = [{ x: 450, y: 150 }]; man.pi = 0; man.spot = { x: 450, y: 150 }
    run(sim, STATS.jam.giveUp - 1)
    expect(man.path).not.toBeNull()
    run(sim, 2)
    expect(man.path).toBeNull()
  })
})

describe('Riflemen: cheap, endless grunts', () => {
  it(`a replacement rifle squad costs ${STATS.riflemen.cost} reserves and a late-starting one arrives ${STATS.riflemen.firstReady} s in`, () => {
    const sim = arena({ rifles: true, roster: [{ id: 'rifles' }], reserves: 10 })
    run(sim, STATS.riflemen.firstReady - 0.5); expect(sim.riflesReady()).toBe(false)
    run(sim, 0.6); expect(sim.riflesReady()).toBe(true)
    sim.callRifles(); expect(sim.reserves).toBe(10 - STATS.riflemen.cost)
  })
  it(`you start with ${STATS.riflemen.squads} rifle squads`, () => {
    expect(arena({ rifles: true }).riflesOnField()).toBe(STATS.riflemen.squads)
  })
})

describe('Special units: called in from a command post', () => {
  const IDS = Object.keys(STATS.specials) as SpecialId[]
  it(`cost, cooldown and first arrival: ${table(IDS, id => `${STATS.specials[id as SpecialId].cost} / ${STATS.specials[id as SpecialId].cooldown} s / ${STATS.specials[id as SpecialId].firstReady} s`)}`, () => {
    for (const id of IDS) {
      // (a gate in the corner gives the engineers a job, so they can be called)
      const sim = arena({ obstacles: [{ k: 'gate', x: 10, y: 10, w: 40, h: 8 }], roster: [{ id }, { id }], reserves: 100 }), sp = STATS.specials[id]
      run(sim, sp.firstReady - 0.5); expect(sim.specialReady(id), id).toBe(false === sp.firstReady > 0 ? true : false)
      run(sim, 0.6); expect(sim.specialReady(id)).toBe(true)
      const before = sim.reserves
      expect(sim.callSpecial(id), `${id} call`).not.toBeNull()
      expect(before - sim.reserves).toBe(sp.cost)
      run(sim, sp.cooldown - 0.5); expect(sim.specialReady(id)).toBe(false)
      run(sim, 0.6); expect(sim.specialReady(id)).toBe(true)
    }
  })
  it(`command calls out the first olive tank, MG, bazooka or flamer it sees and what beats it: the same kind at most every ${STATS.threatCall.sameKind} s, any kind ${STATS.threatCall.anyKind} s apart`, () => {
    const sim = arena()
    big(place(sim, 'khaki', ['rifle'], 450, 450).members[0])
    const said = () => sim.drainEvents().flatMap(v => (v.e === 'radio' && v.from === 'HQ' ? [v.text] : []))
    place(sim, 'olive', ['tank'], 450, 330); run(sim, 0.5)
    expect(said()).toEqual([STATS.units.tank.spotted!.replace('{s}', sectorName(sim.sectorOf({ x: 450, y: 330 })))])
    place(sim, 'olive', ['mg'], 400, 330); run(sim, 0.5)
    expect(said()).toEqual([]) // too soon after the armor call
    run(sim, STATS.threatCall.anyKind)
    place(sim, 'olive', ['mg'], 500, 330); run(sim, 0.5)
    expect(said()).toEqual([STATS.units.mg.spotted!.replace('{s}', sectorName(sim.sectorOf({ x: 500, y: 330 })))])
  })
})

describe('Support powers', () => {
  const TIMERS = (Object.keys(STATS.powers) as PowerId[]).filter(k => STATS.powers[k].kind === 'timer')
  const CPS = (Object.keys(STATS.powers) as PowerId[]).filter(k => STATS.powers[k].kind === 'cp')
  it(`timer powers recharge on their own (first ready / cooldown): ${table(TIMERS, k => `${(STATS.powers as any)[k].firstReady} s / ${(STATS.powers as any)[k].cooldown} s`)}`, () => {
    for (const k of TIMERS) {
      const sim = arena(), P = STATS.powers[k] as { firstReady: number; cooldown: number }
      expect(sim.powerReady(k)).toBe(P.firstReady === 0)
      run(sim, P.firstReady + 0.1)
      expect(sim.callPower(k, { x: 450, y: 300 })).toBe(true)
      expect(sim.powerReadyAt[k]).toBeCloseTo(sim.t + STATS.powers[k as 'uav'].cooldown, 6)
      expect(STATS.powers[k as 'uav'].firstReady).toBe(P.firstReady)
    }
  })
  it(`command-point powers cost: ${table(CPS, k => `${(STATS.powers as any)[k].cost} CP`)}; after a call, that power can't be called again for ${STATS.commandPoints.lockout} s`, () => {
    for (const k of CPS) {
      const sim = arena(); sim.cp = 15
      expect(sim.callPower(k, { x: 450, y: 300 })).toBe(true)
      expect(sim.cp).toBe(15 - STATS.powers[k as 'arty'].cost)
      expect(sim.powerReady(k)).toBe(false)
      run(sim, STATS.commandPoints.lockout - 0.2); expect(sim.powerReady(k)).toBe(false)
      run(sim, 0.3)
      expect(sim.powerReady(k)).toBe(true)
    }
  })
  it(`UAV: everything within ${STATS.powers.uav.radius} px is marked for ${STATS.powers.uav.duration} s`, () => {
    const sim = arena(); place(sim, 'khaki', ['rifle'], 50, 580)
    const inside = place(sim, 'olive', ['rifle'], 450 + STATS.powers.uav.radius - 10, 300).members[0]
    const outside = place(sim, 'olive', ['rifle'], 450 - STATS.powers.uav.radius - 10, 300).members[0]
    sim.callPower('uav', { x: 450, y: 300 }); run(sim, 0.3)
    expect(sim.visK.has(inside)).toBe(true); expect(sim.visK.has(outside)).toBe(false)
    run(sim, STATS.powers.uav.duration)
    expect(sim.visK.has(inside)).toBe(false)
  })
  it(`smoke: a ${STATS.powers.smoke.radius} px cloud that blocks sight for about ${STATS.powers.smoke.duration} s`, () => {
    const sim = arena()
    sim.callPower('smoke', { x: 450, y: 300 }); run(sim, 1.5)
    expect(sim.smokes[0].R).toBe(STATS.powers.smoke.radius)
    expect(sim.los({ x: 450, y: 150 }, { x: 450, y: 450 })).toBe(false)
    run(sim, STATS.powers.smoke.duration)
    expect(sim.los({ x: 450, y: 150 }, { x: 450, y: 450 })).toBe(true)
  })
  it('a squad told to attack walks on through smoke until it can see, instead of waiting for it to clear', () => {
    const sim = arena()
    place(sim, 'olive', ['rifle', 'rifle'], 440, 150)
    const sq = place(sim, 'khaki', ['rifle', 'rifle', 'rifle', 'rifle'], 420, 420)
    sim.uavs.push({ x: 450, y: 200, r: 240, t0: 0, until: 99 }) // the enemy is marked the whole time, so the squad knows where he is
    sim.smokes.push({ x: 450, y: 150, R: 78, t0: -1, until: 99, seed: 1 }) // and the cloud over him never clears
    sim.spotOrder(sq, 450, 150, 60, undefined, true)
    let fired = false
    for (let i = 0; i < 20 * 60 && !fired; i++) { sim.tick(); fired = sq.members.some(m => m.lastFired > 0) }
    expect(fired).toBe(true)
  })
  it(`supply drop: patches up every khaki soldier within ${STATS.powers.supply.radius} px of the crate`, () => {
    const sim = arena()
    const near = place(sim, 'khaki', ['rifle'], 450 + STATS.powers.supply.radius - 10, 300).members[0]
    const far = place(sim, 'khaki', ['rifle'], 450 - STATS.powers.supply.radius - 10, 300).members[0]
    near.hp = far.hp = 10; near.supp = 1
    sim.powerReadyAt.supply = 0; sim.callPower('supply', { x: 450, y: 300 }); run(sim, 3)
    expect(near.hp).toBe(near.maxHp); expect(near.supp).toBe(0); expect(far.hp).toBe(10)
  })
  it(`artillery: ${STATS.powers.arty.shells} shells scattered up to ${STATS.powers.arty.spread} px around the mark, each ${STATS.powers.arty.damage} damage across ${STATS.powers.arty.radius} px`, () => {
    const sim = arena(); sim.cp = 10
    sim.callPower('arty', { x: 450, y: 300 })
    for (const sh of sim.shells) {
      expect(Math.abs(sh.x - 450)).toBeLessThanOrEqual(STATS.powers.arty.spread); expect(Math.abs(sh.y - 300)).toBeLessThanOrEqual(STATS.powers.arty.spread)
      expect(sh.r).toBe(STATS.powers.arty.radius); expect(sh.dmg).toBe(STATS.powers.arty.damage)
    }
  })
  it(`artillery spread is yours to pick: drag out from the mark to scatter the shells anywhere from ${STATS.powers.arty.minSpread} px (one spot) to ${STATS.powers.arty.maxSpread} px (a whole area)`, () => {
    const A = STATS.powers.arty
    const scatter = (to?: { x: number; y: number }) => {
      const sim = arena(); sim.cp = 10
      sim.callPower('arty', { x: 450, y: 300 }, to)
      return Math.max(...sim.shells.map(sh => Math.max(Math.abs(sh.x - 450), Math.abs(sh.y - 300))))
    }
    expect(scatter()).toBeLessThanOrEqual(A.spread)                              // a plain tap: the usual spread
    expect(scatter({ x: 450 + AIM_MIN, y: 300 })).toBeLessThanOrEqual(A.minSpread) // a short drag: as tight as it gets
    expect(scatter({ x: 450 + 2000, y: 300 })).toBeLessThanOrEqual(A.maxSpread) // a huge drag is capped
    expect(scatter({ x: 450 + 2000, y: 300 })).toBeGreaterThan(A.minSpread)
    expect(scatter({ x: 450, y: 300 + 50 })).toBeLessThanOrEqual(50)              // in between: shells land within the ring you drew
  })
  it(`napalm: a line of fires ${STATS.powers.napalm.radius} px across that burn for ${STATS.powers.napalm.burn} s, ${STATS.powers.napalm.damage} damage four times a second`, () => {
    const sim = arena(); sim.cp = 10
    sim.callPower('napalm', { x: 450, y: 300 }); run(sim, 4)
    expect(sim.fires.length).toBe(STATS.powers.napalm.fires)
    for (const f of sim.fires) expect(f.r).toBe(STATS.powers.napalm.radius)
    const f = sim.fires[2], man = big(place(sim, 'olive', ['rifle'], f.x, f.y).members[0])
    const over = sim.fires.filter(g => Math.hypot(g.x - f.x, g.y - f.y) < g.r).length // fires wider than their gap overlap
    run(sim, 1)
    expect(lost(man) / STATS.powers.napalm.damage / over).toBeGreaterThanOrEqual(3); expect(lost(man) / STATS.powers.napalm.damage / over).toBeLessThanOrEqual(5)
    expect(f.until - sim.t).toBeLessThan(STATS.powers.napalm.burn)
    run(sim, STATS.powers.napalm.burn)
    expect(sim.fires.length).toBe(0)
  })
  it(`paratroopers (${STATS.powers.para.cost} CP): five men drop where you mark`, () => {
    const sim = arena(); sim.cp = 10
    sim.callPower('para', { x: 450, y: 300 }); run(sim, 6)
    const para = sim.squads.find(q => q.role === 'para')!
    expect(sim.aliveOf(para).length).toBe(STATS.powers.para.men.length)
    for (const m of para.members) expect(dist(m, { x: 450, y: 300 })).toBeLessThan(60)
  })
  it(`airstrike: ${STATS.powers.air.bombs} bombs in a line, each ${STATS.powers.air.damage} damage across ${STATS.powers.air.radius} px`, () => {
    const sim = arena(); sim.cp = 10
    sim.callPower('air', { x: 450, y: 300 })
    const seen = new Set<any>()
    for (let i = 0; i < 300; i++) { sim.tick(); for (const sh of sim.shells) seen.add(sh) }
    expect(seen.size).toBe(STATS.powers.air.bombs)
    for (const sh of seen) { expect(sh.r).toBe(STATS.powers.air.radius); expect(sh.dmg).toBe(STATS.powers.air.damage) }
  })
  it(`smoke takes ${STATS.powers.smoke.fadeIn} s to bloom before it blocks sight`, () => {
    const sim = arena(), P = STATS.powers.smoke
    sim.callPower('smoke', { x: 450, y: 300 }); run(sim, P.fadeIn - 0.1)
    expect(sim.los({ x: 450, y: 150 }, { x: 450, y: 450 })).toBe(true)
    run(sim, 0.2)
    expect(sim.los({ x: 450, y: 150 }, { x: 450, y: 450 })).toBe(false)
  })
  it(`the supply crate hangs under its chute for ${STATS.powers.supply.fall} s before anyone can use it`, () => {
    const sim = arena(), man = place(sim, 'khaki', ['rifle'], 450, 300).members[0]
    man.hp = 10; sim.powerReadyAt.supply = 0; sim.callPower('supply', { x: 450, y: 300 })
    run(sim, STATS.powers.supply.fall - 0.1); expect(man.hp).toBe(10)
    run(sim, 0.2); expect(man.hp).toBe(man.maxHp)
  })
  it(`artillery: the first shell lands ${STATS.powers.arty.delay} s after the call, then one every ${STATS.powers.arty.gap} s`, () => {
    const sim = arena(); sim.cp = 10
    sim.callPower('arty', { x: 450, y: 300 })
    sim.shells.forEach((sh, i) => expect(sh.land).toBeCloseTo(STATS.powers.arty.delay + i * STATS.powers.arty.gap, 5))
  })
  it(`napalm: ${STATS.powers.napalm.fires} fires ${STATS.powers.napalm.fireGap} px apart; tanks take x${STATS.powers.napalm.vsArmor} of the burn and each burn pins by ${STATS.powers.napalm.pin}`, () => {
    const sim = arena(), P = STATS.powers.napalm; sim.cp = 10
    sim.callPower('napalm', { x: 450, y: 300 }); run(sim, 4)
    const ys = sim.fires.map(f => f.y).sort((a, b) => a - b)
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeCloseTo(P.fireGap, 5)
    // the same napalm run twice: once on a tank, once on a man, each alone in the first fire
    const burn = (k: 'tank' | 'rifle') => {
      const sim = arena(); sim.cp = 10; sim.callPower('napalm', { x: 450, y: 300 }); run(sim, 4)
      const f = sim.fires[0], u = big(place(sim, 'olive', [k], f.x, f.y).members[0]); u.supp = 0
      run(sim, 0.26)
      return { u, over: sim.fires.filter(g => Math.hypot(g.x - u.x, g.y - u.y) < g.r).length }
    }
    const tank = burn('tank').u, { u: man, over } = burn('rifle')
    expect(lost(tank)).toBeCloseTo(lost(man) * P.vsArmor, 5)
    expect(man.supp).toBeGreaterThan(0)
    expect(man.supp).toBeLessThanOrEqual(P.pin * over + 0.001)
  })
  it(`planes fly at ${table(['napalm', 'para', 'air'], k => `${(STATS.powers as any)[k].planeSpeed} px/s`)}`, () => {
    for (const k of ['napalm', 'para', 'air'] as const) {
      const sim = arena(); sim.cp = 15
      sim.callPower(k, { x: 450, y: 300 }); const p0 = { ...sim.planes[0] }
      run(sim, 0.5)
      expect(dist(p0, sim.planes[0])).toBeCloseTo(STATS.powers[k].planeSpeed * 0.5, 0)
    }
  })
  it(`paratroopers float down for ${STATS.powers.para.fall} s and land in a ring ${STATS.powers.para.spread} px around their leader`, () => {
    const sim = arena(), P = STATS.powers.para; sim.cp = 10
    sim.callPower('para', { x: 450, y: 300 })
    while (!sim.paraFall.length) sim.tick()
    const g = sim.paraFall[0]
    expect(g.land - sim.t).toBeCloseTo(P.fall, 1)
    expect(g.pts.length).toBe(P.men.length)
    for (const p of g.pts.slice(1)) expect(dist(p, g.pts[0])).toBeLessThanOrEqual(P.spread + 1)
  })
  it(`airstrike bombs fall ${STATS.powers.air.bombGap} px apart, each drifting up to ${STATS.powers.air.scatter} px off the line`, () => {
    const sim = arena(), P = STATS.powers.air; sim.cp = 10
    sim.callPower('air', { x: 450, y: 300 })
    const seen = new Set<any>()
    for (let i = 0; i < 300; i++) { sim.tick(); for (const sh of sim.shells) seen.add(sh) }
    const ys = [...seen].map(sh => sh.y).sort((a, b) => a - b)
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeCloseTo(P.bombGap, 5)
    for (const sh of seen) expect(Math.abs(sh.x - 450)).toBeLessThanOrEqual(P.scatter)
  })
  it(`olive mortar shells: ${STATS.explosion.damage} damage across ${STATS.explosion.radius} px`, () => {
    const sim = arena()
    const hit = big(place(sim, 'khaki', ['rifle'], 450, 300).members[0]), safe = big(place(sim, 'khaki', ['rifle'], 450 + STATS.explosion.radius + 4, 300).members[0])
    sim.shells.push({ x: 450, y: 300, land: sim.t + 0.05 }); run(sim, 0.2)
    expect(lost(hit)).toBeGreaterThanOrEqual(STATS.explosion.damage); expect(lost(safe)).toBe(0)
  })
})

describe('Helicopter gunships', () => {
  const H = () => STATS.powers.heli
  const mark = { x: 450, y: 200 }
  /** Call the gunships on the mark and fly them until every one is hovering. */
  const callHelis = (sim: Sim) => {
    sim.cp = 15; sim.powerReadyAt.heli = 0
    expect(sim.callPower('heli', mark)).toBe(true)
    for (let i = 0; i < 600 && !sim.helis.every(h => h.state === 'hover'); i++) sim.tick()
  }
  const heliShots = (sim: Sim) => sim.drainEvents().filter(e => e.e === 'shot' && e.from === 'heli').length
  it(`${STATS.powers.heli.helis} gunships (${STATS.powers.heli.cost} CP) fly out from HQ at ${STATS.powers.heli.speed} px/s and hover in a ring ${STATS.powers.heli.spread} px round the mark`, () => {
    const sim = arena(); sim.cp = 15
    sim.callPower('heli', mark)
    expect(sim.helis.length).toBe(H().helis)
    const hq = sim.hq(); for (const h of sim.helis) expect(Math.abs(h.y - hq.y)).toBeLessThan(1)
    const p0 = sim.helis.map(h => ({ x: h.x, y: h.y }))
    run(sim, 0.5)
    sim.helis.forEach((h, i) => expect(dist(p0[i], h)).toBeCloseTo(H().speed * 0.5, 0))
    callHelis(sim)
    for (const h of sim.helis) expect(dist(h, mark)).toBeCloseTo(H().spread, 0)
  })
  it(`they shoot olive men within ${STATS.powers.heli.radius} px of the mark for ${STATS.powers.heli.duration} s, then fly back to HQ`, () => {
    const sim = arena()
    const inside = big(place(sim, 'olive', ['rifle'], mark.x + H().radius - 10, mark.y).members[0])
    const outside = big(place(sim, 'olive', ['rifle'], mark.x - H().radius - 10, mark.y).members[0])
    callHelis(sim)
    for (const h of sim.helis) { expect(h.until - sim.t).toBeLessThanOrEqual(H().duration); expect(h.until - sim.t).toBeGreaterThan(H().duration - 1) }
    const first = Math.min(...sim.helis.map(h => h.until)), last = Math.max(...sim.helis.map(h => h.until))
    run(sim, first - sim.t - 0.05)
    expect(lost(inside)).toBeGreaterThan(0); expect(lost(outside)).toBe(0)
    expect(sim.helis.every(h => h.state === 'hover')).toBe(true)
    run(sim, last - sim.t + 0.05)
    expect(sim.helis.every(h => h.state === 'out')).toBe(true)
    run(sim, 10)
    expect(sim.helis.length).toBe(0)
  })
  it(`each heli fires a round every ${STATS.powers.heli.rate} s; a round hits ${STATS.powers.heli.accuracy * 100}% of the time for ${STATS.powers.heli.damage} damage (x${STATS.powers.heli.vsArmor} on tanks) and pins by ${STATS.powers.heli.pin}`, () => {
    const sim = arena(), man = big(place(sim, 'olive', ['rifle'], mark.x, mark.y).members[0])
    callHelis(sim); sim.drainEvents()
    dice(sim, [], 0) // every round hits, damage rolls low (x0.8)
    const before = lost(man); man.supp = 0
    run(sim, 1)
    const shots = heliShots(sim)
    expect(shots).toBeGreaterThanOrEqual(Math.floor(H().helis / H().rate) - H().helis); expect(shots).toBeLessThanOrEqual(Math.ceil(H().helis / H().rate) + H().helis)
    expect(lost(man) - before).toBeCloseTo(shots * H().damage * 0.8, 3)
    expect(man.supp).toBeGreaterThan(0)
    // a tank takes x vsArmor
    const sim2 = arena(), tank = big(place(sim2, 'olive', ['tank'], mark.x, mark.y).members[0])
    callHelis(sim2); sim2.drainEvents(); dice(sim2, [], 0)
    const b2 = lost(tank); run(sim2, 1)
    expect(lost(tank) - b2).toBeCloseTo(heliShots(sim2) * H().damage * H().vsArmor * 0.8, 3)
    // pinning: one round
    const sim3 = arena(), m3 = big(place(sim3, 'olive', ['rifle'], mark.x, mark.y).members[0])
    callHelis(sim3); dice(sim3, [], 0.99); m3.supp = 0; S(sim3).heliFire(sim3.helis[0])
    expect(m3.supp).toBeCloseTo(H().pin, 5)
    // accuracy: a roll just over it misses
    const sim4 = arena(), m4 = big(place(sim4, 'olive', ['rifle'], mark.x, mark.y).members[0])
    callHelis(sim4); const b4 = lost(m4); dice(sim4, [0, H().accuracy + 0.01]); S(sim4).heliFire(sim4.helis[0])
    expect(lost(m4)).toBe(b4)
    dice(sim4, [0, H().accuracy - 0.01]); S(sim4).heliFire(sim4.helis[0])
    expect(lost(m4)).toBeGreaterThan(b4)
  })
  it(`olive machine guns and bazookas shoot back: they hit a heli ${STATS.powers.heli.aaHit * 100}% of the time; bullets do x${STATS.powers.heli.bulletDamage}, rockets hit in full; each heli has ${STATS.powers.heli.hp} health`, () => {
    const sim = arena()
    callHelis(sim)
    const h = sim.helis[0]; expect(h.hp).toBe(H().hp)
    const mg = place(sim, 'olive', ['mg'], h.x, h.y + 120).members[0]
    expect(sim.heliInReach(mg)).not.toBe(null)
    expect(sim.heliInReach(place(sim, 'olive', ['rifle'], h.x, h.y + 60).members[0])).toBe(null) // riflemen don't bother
    dice(sim, [], 0); S(sim).shootHeli(mg, h)
    expect(H().hp - h.hp).toBeCloseTo(STATS.weapons.mg.damage * H().bulletDamage * 0.8, 3)
    const hp1 = h.hp; dice(sim, [H().aaHit + 0.01], 0.5); mg.cool = 0; S(sim).shootHeli(mg, h)
    expect(h.hp).toBe(hp1)
    // a bazooka rocket that hits does its full damage when it gets there
    const sim2 = arena(); callHelis(sim2)
    const h2 = sim2.helis[0], baz = place(sim2, 'olive', ['bazooka'], h2.x, h2.y + 100).members[0]
    dice(sim2, [], 0); S(sim2).shootHeli(baz, h2); baz.cool = 99
    run(sim2, 1)
    expect(H().hp - h2.hp).toBeCloseTo(STATS.weapons.bazooka.damage, 3)
  })
  it(`a heli down to ${STATS.powers.heli.smokeAt * 100}% health breaks off and flies home early`, () => {
    const sim = arena(); callHelis(sim)
    const h = sim.helis[0]
    sim.hurtHeli(h, H().hp * (1 - H().smokeAt) - 1); expect(h.state).toBe('hover')
    sim.hurtHeli(h, 2); expect(h.state).toBe('out')
  })
  it(`a wrecked heli spins down for ${STATS.powers.heli.fall} s, then crashes: ${STATS.powers.heli.crashDamage} damage across ${STATS.powers.heli.crashRadius} px, never to khaki`, () => {
    const sim = arena(); callHelis(sim)
    const h = sim.helis[0]
    const o = big(place(sim, 'olive', ['rifle'], h.x, h.y).members[0]), k = big(place(sim, 'khaki', ['rifle'], h.x + 8, h.y).members[0])
    const far = big(place(sim, 'olive', ['rifle'], h.x, h.y + H().crashRadius + 40).members[0])
    sim.helis = [h] // just this one, so nobody else's minigun muddles the sums
    sim.hurtHeli(h, 1e9); expect(h.state).toBe('down')
    const bo = lost(o), bk = lost(k), t0 = sim.t
    const quiet = (sec: number) => { for (let i = 0; i < Math.round(sec * 60); i++) { o.cool = k.cool = far.cool = 99; sim.tick() } } // nobody shoots
    quiet(H().fall - 0.1); expect(sim.helis.includes(h)).toBe(true)
    quiet(0.2); expect(sim.helis.includes(h)).toBe(false)
    expect(sim.t - t0).toBeGreaterThan(H().fall - 0.05)
    expect(lost(o) - bo).toBeGreaterThan(H().crashDamage * 0.4)
    expect(lost(o) - bo).toBeLessThanOrEqual(H().crashDamage + 20)
    expect(lost(k)).toBe(bk)
    expect(far.hp).toBe(far.maxHp)
  })
})

describe('Command points', () => {
  it(`you start with ${STATS.commandPoints.start} and can bank at most ${STATS.commandPoints.max}`, () => {
    const sim = arena()
    expect(sim.cp).toBe(STATS.commandPoints.start)
    sim.addCp(100); expect(sim.cp).toBe(STATS.commandPoints.max)
  })
  it(`each olive soldier killed earns ${STATS.commandPoints.perKill}; a tank earns 1 more`, () => {
    const sim = arena(), c0 = sim.cp
    sim.kill(place(sim, 'olive', ['rifle'], 450, 300).members[0], 'melt')
    expect(sim.cp - c0).toBeCloseTo(STATS.commandPoints.perKill, 6)
    sim.kill(place(sim, 'olive', ['tank'], 450, 200).members[0], 'melt')
    expect(sim.cp - c0).toBeCloseTo(STATS.commandPoints.perKill * 2 + 1, 6)
  })
  it(`each olive wave that comes in earns ${STATS.commandPoints.perWave}`, () => {
    const sim = new Sim(sandbox, { seed: 3, events: false, noRifles: true })
    while (sim.t < RANGE.sandbox.waves![0].at - 0.05) sim.tick()
    const c0 = sim.cp
    while (!sim.ms.wave) sim.tick()
    expect(sim.ms.wave).toBe(1); expect(sim.cp - c0).toBeCloseTo(STATS.commandPoints.perWave, 6)
  })
})

describe('Objectives', () => {
  it(`more than ${STATS.capture.maxMen} men in the circle don't capture any faster`, () => {
    const prog = (n: number) => {
      const sim = arena({ points: [{ id: 'hill', name: 'Hill', x: 450, y: 300, r: 70, owner: 'olive' }] })
      place(sim, 'khaki', Array(n).fill('rifle'), 400, 300); run(sim, 2)
      return sim.point('hill').prog + 100
    }
    expect(prog(6)).toBeCloseTo(prog(STATS.capture.maxMen), 1)
    expect(prog(STATS.capture.maxMen)).toBeCloseTo(2 * STATS.capture.maxMen * STATS.capture.ratePerMan, 0)
  })
  it(`the khaki trucks fall at x${STATS.capture.baseMult} the normal speed`, () => {
    const sim = arena({ points: [{ id: 'base', name: 'Trucks', x: 450, y: 300, r: 70, owner: 'khaki', base: true }] })
    place(sim, 'olive', ['rifle', 'rifle'], 430, 300); run(sim, 2)
    expect(100 - sim.point('base').prog).toBeCloseTo(2 * 2 * STATS.capture.ratePerMan * STATS.capture.baseMult, 0)
  })
})

describe('Mission difficulty (for Matt and Claude, never shown to players)', () => {
  const bar = STATS.difficulty.winBar
  it(`a mission is Easy if the relaxed bot (orders every ${STATS.difficulty.orderEvery.relaxed} s) wins ${bar * 100}% of games, Medium if it takes the steady bot (every ${STATS.difficulty.orderEvery.steady} s), Hard if it takes the commander`, () => {
    expect(measuredTier({ relaxed: bar, steady: 1, commander: 1 })).toBe('easy')
    expect(measuredTier({ relaxed: bar - 0.01, steady: bar, commander: 1 })).toBe('medium')
    expect(measuredTier({ relaxed: 0, steady: bar - 0.01, commander: bar })).toBe('hard')
    expect(measuredTier({ relaxed: 0, steady: 0, commander: bar - 0.01 })).toBe('too hard')
  })
  it('the bots differ only in how often they give orders', () => {
    const looks = (style: BotStyle) => {
      const sim = arena(); let n = 0
      const seen = sim.khakiSquads.bind(sim), bot = new Bot(sim, style)
      sim.khakiSquads = () => { n++; return seen() }
      for (let k = 0; k <= 240; k++) { sim.t = k / 2; const was = n; bot.think(); if (n > was) n = was + 1 }
      return n
    }

    expect(looks('commander')).toBe(Math.floor(120 / STATS.difficulty.orderEvery.commander) + 1)
    expect(looks('steady')).toBe(Math.floor(120 / STATS.difficulty.orderEvery.steady) + 1)
    expect(looks('relaxed')).toBe(Math.floor(120 / STATS.difficulty.orderEvery.relaxed) + 1)
  })
  it('fair reserves cover 9 of 10 wins plus a fifth to spare, rounded up to the next 5', () => {
    expect(fairReserves([10, 20, 20, 30, 30, 30, 40, 40, 50, 95])).toBe(60)
    expect(fairReserves([0, 0])).toBe(10)
    expect(fairReserves([])).toBe(null)
  })
  it(`a win should take ${STATS.difficulty.winTime[0] / 60} to ${STATS.difficulty.winTime[1] / 60} minutes`, () => {
    const [lo, hi] = STATS.difficulty.winTime
    expect(inTargetLength(lo)).toBe(true); expect(inTargetLength(hi)).toBe(true)
    expect(inTargetLength(lo - 1)).toBe(false); expect(inTargetLength(hi + 1)).toBe(false)
  })
})
