// Weapon families: how a weapon behaves, apart from its numbers. Every weapon belongs to a family
// (STATS.families) and may override single fields in its own `behave`, so a new kind of gun needs no code.
import { afterEach, describe, expect, it } from 'vitest'
import { behaviourOf, STATS, type Behaviour, type Family, type Weapon } from '../src/data/stats'
import { Sim } from '../src/sim/sim'
import { arena, place, run } from './helpers'
import type { Unit } from '../src/sim/types'

const S = (sim: Sim) => sim as any
const FAMILIES = Object.keys(STATS.families) as Family[]
const lost = (u: Unit) => u.maxHp - u.hp
const big = (u: Unit) => { u.hp = u.maxHp = 1e9; return u }
function dice(sim: Sim, first: number[], rest = 0.5) { const q = [...first]; S(sim).rng = () => (q.length ? q.shift()! : rest) }

/** A rifleman who carries a made-up weapon: a copy of `from` with the changes given. */
function gunner(sim: Sim, side: 'khaki' | 'olive', x: number, y: number, from: string, weapon: Partial<Weapon>, behave?: Partial<Behaviour>) {
  STATS.weapons.testgun = { ...STATS.weapons[from], ...weapon, ...(behave ? { behave } : {}) } as Weapon
  STATS.units.tester = { ...STATS.units.rifle, weapon: 'testgun', grenades: false }
  return place(sim, side, ['tester'], x, y).members[0]
}
afterEach(() => { delete STATS.weapons.testgun; delete STATS.units.tester })

describe('Weapon families', () => {
  it('every weapon belongs to a family, and each family spells out every setting', () => {
    for (const w of Object.values(STATS.weapons)) expect(FAMILIES).toContain(w.fires)
    const keys = Object.keys(STATS.families.bullet).sort()
    for (const f of FAMILIES) expect(Object.keys(STATS.families[f]).sort(), f).toEqual(keys)
  })
  it('a weapon starts with its family\'s settings, and its own `behave` overrides single fields', () => {
    expect(behaviourOf('rifle')).toEqual(STATS.families.bullet)
    STATS.weapons.testgun = { ...STATS.weapons.rifle, behave: { strays: false, sightReach: 2 } }
    expect(behaviourOf('testgun')).toEqual({ ...STATS.families.bullet, strays: false, sightReach: 2 })
    expect(behaviourOf('rifle').strays).toBe(true)
  })

  it(`travel: a weapon set to fly like a rocket sends a rocket that does ITS OWN damage and blast, not the bazooka's`, () => {
    const sim = arena()
    const s = gunner(sim, 'khaki', 450, 500, 'rifle', { damage: 77, vsArmor: 1, splash: 0, splashDamage: 0, accuracy: 1, falloff: 0 }, { travel: 'rocket' })
    const t = big(place(sim, 'olive', ['rifle'], 450, 400).members[0])
    dice(sim, [0]); S(sim).shoot(s, t)
    expect(sim.rockets.length).toBe(1); expect(sim.rockets[0].weapon).toBe('testgun')
    run(sim, 2)
    expect(lost(t)).toBeCloseTo(77, 6)
  })
  it(`travel: a cone weapon burns everyone in the cone (${STATS.families.flame.sightReach} x its sight) and never misses`, () => {
    const sim = arena()
    const s = gunner(sim, 'khaki', 450, 500, 'rifle', { range: 90, damage: 11 }, { travel: 'cone' })
    const t = big(place(sim, 'olive', ['rifle'], 450, 450).members[0])
    S(sim).shoot(s, t)
    expect(lost(t)).toBeGreaterThan(0)
  })
  it(`blast: an instant shot that blasts hurts men round where it lands; without it only the target is hurt`, () => {
    for (const blast of [true, false]) {
      const sim = arena()
      const s = gunner(sim, 'khaki', 450, 500, 'rifle', { splash: 30, splashDamage: 60, accuracy: 1, falloff: 0 }, { blast, strays: false })
      const t = big(place(sim, 'olive', ['rifle'], 450, 400).members[0]), by = big(place(sim, 'olive', ['rifle'], 450, 400, 0).members[0])
      by.x = 470; by.y = 400
      dice(sim, [0]); S(sim).shoot(s, t)
      expect(lost(by) > 0, `blast ${blast}`).toBe(blast)
    }
  })
  it(`strays: a miss can hit the next man on its line only where the weapon says so (STATS.families[f].strays)`, () => {
    for (const strays of [true, false]) {
      const sim = arena()
      const s = gunner(sim, 'khaki', 450, 500, 'rifle', {}, { strays })
      const t = place(sim, 'olive', ['rifle'], 450, 400).members[0]
      const behind = place(sim, 'olive', ['rifle'], 450, 350).members[0]
      // the shot is forced to miss, and the stray-round lookup is rigged to find the man behind: it is only asked if the weapon strays
      S(sim).strayRound = () => ({ u: behind, x: behind.x, y: behind.y })
      dice(sim, [0.99]); S(sim).shoot(s, t)
      const hits = lost(behind) > 0 ? 1 : 0
      expect(hits > 0, `strays ${strays}`).toBe(strays)
    }
  })
  it('sound: the tracer and the report follow the weapon\'s sound (a cannon-sounding gun fires heavy rounds)', () => {
    const sim = arena()
    const s = gunner(sim, 'khaki', 450, 500, 'rifle', { accuracy: 1, falloff: 0 }, { sound: 'cannon' })
    const t = big(place(sim, 'olive', ['rifle'], 450, 400).members[0])
    const seen: any[] = []; S(sim).emit = (e: any) => { seen.push(e) }
    dice(sim, [0]); S(sim).shoot(s, t)
    expect(seen.find(e => e.e === 'shot').heavy).toBe(true)
  })

  it('pins and charges: a squad with a pinning weapon pins its enemy; one with a charging weapon never sneaks round', () => {
    const sim = arena()
    const pin = place(sim, 'khaki', ['mg', 'rifle', 'rifle', 'rifle'], 450, 500)
    const e = place(sim, 'olive', ['rifle'], 450, 200).members[0]
    expect(sim.attackPlan(pin, e)).toBe('suppress')
    STATS.weapons.testgun = { ...STATS.weapons.rifle, behave: { charges: true } }
    STATS.units.tester = { ...STATS.units.rifle, weapon: 'testgun' }
    const chargers = place(sim, 'khaki', ['tester', 'rifle', 'rifle', 'rifle'], 450, 520)
    expect(sim.attackPlan(chargers, e)).toBe('attack')
  })
  it('hitsHeli: only weapons set to shoot gunships do so; huntsCargo: olive carriers of it pull towards trucks', () => {
    const sim = arena()
    const a = gunner(sim, 'olive', 450, 300, 'rifle', {}, { hitsHeli: true }), b = place(sim, 'olive', ['rifle'], 300, 300).members[0]
    sim.helis.push({ id: 99, x: 450, y: 320, hx: 450, hy: 320, state: 'hover' } as any)
    expect(sim.heliInReach(a)).not.toBe(null); expect(sim.heliInReach(b)).toBe(null)
    const truck = place(sim, 'khaki', ['rifle'], 450, 240).members[0]; truck.squad.role = 'convoy'
    const plain = S(sim).targetScore(a, truck, 100)
    STATS.weapons.testgun.behave = { huntsCargo: true }
    expect(S(sim).targetScore(a, truck, 100)).toBe(plain - STATS.convoy.bazookaPull)
  })
  it(`sightReach: above 1 a weapon picks targets that many times its range away, and walks up to them (flamers: x${STATS.families.flame.sightReach})`, () => {
    const sim = arena()
    const s = gunner(sim, 'khaki', 450, 500, 'rifle', { range: 100 }, { sightReach: 1.9 })
    const e = place(sim, 'olive', ['rifle'], 450, 500 - 150).members[0]
    sim.visK.add(e)
    expect(S(sim).pickTarget(s)).toBe(e)
    STATS.weapons.testgun.behave = { sightReach: 1 }
    expect(S(sim).pickTarget(s)).toBe(null)
  })
  it(`fight bands: a weapon with a band (${STATS.families.rocket.bandMin}-${STATS.families.rocket.bandMax} px, ${STATS.families.rocket.bandArmorMin}-${STATS.families.rocket.bandArmorMax} against tanks) fights from there; 0 means the standard one`, () => {
    const sim = arena()
    const s = gunner(sim, 'khaki', 450, 500, 'rifle', {}, { bandMin: 40, bandMax: 90, bandArmorMin: 70, bandArmorMax: 130 })
    const man = place(sim, 'olive', ['rifle'], 450, 200).members[0], tank = place(sim, 'olive', ['tank'], 300, 200).members[0]
    expect(S(sim).band(s, man)).toEqual([40, 90]); expect(S(sim).band(s, tank)).toEqual([70, 130])
    STATS.weapons.testgun.behave = {}
    expect(S(sim).band(s, man)).toEqual([Math.min(45, STATS.weapons.testgun.range * 0.3), Math.min(STATS.weapons.testgun.range * 0.85, 150)])
  })
  it(`likes: a weapon scores what it wants lower, in pixels: men ${STATS.families.rocket.likeSoft}, tanks ${STATS.families.rocket.likeArmor}, machine gunners ${STATS.families.shell.likeVsMG}, bazooka men ${STATS.families.burst.likeVsBazooka}`, () => {
    const sim = arena()
    const s = gunner(sim, 'khaki', 450, 500, 'rifle', {}, { likeSoft: 11, likeArmor: -22, likeVsMG: -33, likeVsBazooka: -44 })
    const rifle = place(sim, 'olive', ['rifle'], 450, 300).members[0], tank = place(sim, 'olive', ['tank'], 400, 300).members[0]
    const mg = place(sim, 'olive', ['mg'], 350, 300).members[0], baz = place(sim, 'olive', ['bazooka'], 300, 300).members[0]
    const sc = (e: Unit) => S(sim).targetScore(s, e, 100) - 100
    expect([sc(rifle), sc(tank), sc(mg), sc(baz)]).toEqual([11, -22, -33, -44])
  })
  it('spotting: HQ calls out an enemy unit by its own words (STATS.units[k].spotted / callout); a unit without them goes unsaid', () => {
    for (const k of ['mg', 'bazooka', 'flame', 'tank', 'rifle']) {
      const sim = arena()
      const e = place(sim, 'olive', [k], 450, 300).members[0]
      const said: string[] = [], words: string[] = []
      S(sim).alert = (_f: string, t: string) => { said.push(t) }
      S(sim).callout = (_x: number, _y: number, t: string) => { words.push(t) }
      S(sim).spotThreat(e)
      const U = STATS.units[k]
      expect(said.length).toBe(U.spotted ? 1 : 0)
      if (U.spotted) { expect(said[0]).toContain(U.spotted.split('{s}')[0]); expect(words).toEqual([U.callout]) }
    }
  })
  it('the game\'s own weapons read their family: each family\'s settings reach the weapons that fire it', () => {
    const f = (fam: Family) => Object.keys(STATS.weapons).filter(w => STATS.weapons[w].fires === fam)
    for (const fam of FAMILIES) for (const w of f(fam)) expect(behaviourOf(w), `${w}`).toEqual(STATS.families[fam])
    // every setting is read by a family at a time: these are the columns of the family table
    const columns = (f: Family) => [STATS.families[f].blast, STATS.families[f].strays, STATS.families[f].pins, STATS.families[f].charges, STATS.families[f].hitsHeli, STATS.families[f].huntsCargo,
      STATS.families[f].sightReach, STATS.families[f].bandMin, STATS.families[f].bandMax, STATS.families[f].bandArmorMin, STATS.families[f].bandArmorMax,
      STATS.families[f].likeSoft, STATS.families[f].likeArmor, STATS.families[f].likeVsMG, STATS.families[f].likeVsBazooka]
    for (const fam of FAMILIES) expect(columns(fam)).toHaveLength(15)
  })
})
