// A pack's own kinds of support power (src/sim/power-styles.ts). The army men game has none, so these tests
// switch each one on by hand and off again.
import { afterEach, describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { POWER_STYLES } from '../src/data/power-styles'
import { domeStop, frozen, type PowerStyles } from '../src/sim/power-styles'
import { arena, place, run } from './helpers'

const on = (s: PowerStyles) => Object.assign(POWER_STYLES, s)
afterEach(() => { for (const k of Object.keys(POWER_STYLES)) delete (POWER_STYLES as Record<string, unknown>)[k] })
const field = () => { const sim = arena(); sim.cp = 99; return sim }
const hp = (us: { hp: number; alive: boolean }[]) => us.reduce((n, u) => n + (u.alive ? u.hp : 0), 0)

describe('Power styles', () => {
  it('the army men game has none: smoke is smoke and an airstrike is a plane', () => {
    expect(POWER_STYLES).toEqual({})
    const sim = field(); sim.callPower('smoke', { x: 400, y: 300 }); sim.callPower('air', { x: 400, y: 300 })
    expect([sim.smokes.length, sim.planes.length, sim.domes.length, sim.sweeps.length]).toEqual([1, 1, 0, 0])
  })
  it('a shield dome stops enemy shots from outside, not yours and not from inside', () => {
    on({ smoke: { as: 'dome' } })
    const sim = field(); sim.callPower('smoke', { x: 400, y: 300 }); run(sim, STATS.powers.smoke.fadeIn + 0.5)
    const out = { x: 700, y: 300 }, inn = { x: 400, y: 300 }
    expect(domeStop(sim, 'olive', out, inn)!.x).toBeCloseTo(400 + STATS.powers.smoke.radius, 0)
    expect(domeStop(sim, 'khaki', inn, out)).toBeNull()
    expect(domeStop(sim, 'olive', { x: 410, y: 300 }, inn)).toBeNull()
  })
  it('men under a dome take no harm from a rank firing at them, and shoot back', () => {
    on({ smoke: { as: 'dome' } })
    const sim = field(), ours = place(sim, 'khaki', ['rifle', 'rifle', 'rifle'], 380, 300), them = place(sim, 'olive', ['rifle', 'rifle', 'rifle', 'rifle'], 370, 150)
    sim.callPower('smoke', { x: 400, y: 300 }); run(sim, 1); const before = hp(ours.members), foe = hp(them.members); run(sim, 9)
    expect(hp(ours.members)).toBe(before); expect(hp(them.members)).toBeLessThan(foe)
  })
  it('an EMP freezes the enemy in its circle, tanks too, and it wears off', () => {
    on({ napalm: { as: 'emp', delay: 0.5, radius: 80, freeze: 4, freezeArmor: 4 } })
    const sim = field(), near = place(sim, 'olive', ['tank', 'rifle'], 380, 300, 60).members, far = place(sim, 'olive', ['rifle'], 700, 300).members[0], ours = place(sim, 'khaki', ['rifle'], 440, 300).members[0]
    sim.callPower('napalm', { x: 410, y: 300 }); run(sim, 0.7)
    expect(near.every(u => frozen(sim, u))).toBe(true); expect(frozen(sim, far)).toBe(false); expect(frozen(sim, ours)).toBe(false)
    const at = near.map(u => [u.x, u.y]); run(sim, 1); expect(near.filter(u => u.alive).every(u => at.some(([x, y]) => x === u.x && y === u.y))).toBe(true)
    run(sim, 4); expect(near.some(u => frozen(sim, u))).toBe(false)
  })
  it('a beam sweep burns the enemy along its line and spares your men', () => {
    on({ air: { as: 'sweep', delay: 0.5, speed: 200, width: 30, damage: 1000, vsArmor: 0.5 } })
    const sim = field(), them = place(sim, 'olive', ['rifle', 'rifle', 'rifle'], 380, 300).members, ours = place(sim, 'khaki', ['rifle'], 400, 330).members[0]
    ours.hp = 1e6; for (const u of them) u.frozenUntil = 99
    sim.callPower('air', { x: 400, y: 300 }, { x: 600, y: 300 }); run(sim, 4)
    expect(them.some(u => u.alive)).toBe(false); expect(ours.alive).toBe(true); expect(sim.sweeps).toHaveLength(0)
  })
  it('drop pods crush what they land on and leave their men', () => {
    on({ para: { as: 'pods', crush: 34, damage: 500 } })
    const sim = field(), under = place(sim, 'olive', ['rifle'], 400, 300).members[0]; under.frozenUntil = 99
    sim.callPower('para', { x: 400, y: 300 }); run(sim, STATS.powers.para.fall + 0.2)
    expect(under.alive).toBe(false); expect(sim.squads.find(q => q.role === 'para')!.members).toHaveLength(STATS.powers.para.men.length)
  })
  it('a sentry turret lands, shoots the enemy in reach and packs up', () => {
    on({ heli: { as: 'turret', fall: 1, duration: 8, range: 170, rate: 0.1, accuracy: 0.9, damage: 30, vsArmor: 0.2, pin: 0.1 } })
    const sim = field(), them = place(sim, 'olive', ['rifle', 'rifle'], 380, 200).members, far = place(sim, 'olive', ['rifle'], 850, 60).members[0]
    for (const u of [...them, far]) u.frozenUntil = 99
    sim.callPower('heli', { x: 400, y: 300 }); run(sim, 0.8); expect(them.every(u => u.hp === u.maxHp)).toBe(true)
    run(sim, 6); expect(them.some(u => u.alive)).toBe(false); expect(far.hp).toBe(far.maxHp)
    run(sim, 3); expect(sim.turrets).toHaveLength(0)
  })
})
