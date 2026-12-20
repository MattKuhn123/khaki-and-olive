// Commendations a map lists must be ones its squads, powers and enemy make possible (audit 2026-12-20),
// and Tank buster counts only khaki rockets. Uses the frozen test range, never the game's own maps.
import { describe, expect, it } from 'vitest'
import type { CustomMap } from '../src/data/maps'
import { customMission } from '../src/missions/custom'
import { RANGE } from './test-range'
import { arena, place, run } from './helpers'

const ribbonsOf = (edit: (m: CustomMap) => void) => {
  const m = structuredClone(RANGE.sandbox); edit(m)
  return customMission(m.id, () => [m]).ribbons
}
const tanks = (n: number) => (m: CustomMap) => { m.garrisons.push({ name: 'Armor', key: 'Z', men: Array.from({ length: n }, (_, i) => ({ k: 'tank' as const, x: 700 + i * 60, y: 200 })) }) }

describe('which commendations a map lists', () => {
  it('Steel rain only with artillery, Bombs away only with the airstrike', () => {
    expect(ribbonsOf(m => { m.powers = ['uav', 'air'] })).not.toContain('rain')
    expect(ribbonsOf(m => { m.powers = ['arty'] })).toContain('rain')
    expect(ribbonsOf(m => { m.powers = ['arty'] })).not.toContain('bombs')
  })
  it('Big gun only when khaki can field a tank', () => {
    expect(ribbonsOf(m => { m.roster = [{ id: 'rifles', start: true }, { id: 'bazooka' }] })).not.toContain('biggun')
    expect(ribbonsOf(m => { m.roster = [{ id: 'rifles', start: true }, { id: 'ltank' }] })).toContain('biggun')
  })
  it('Tank buster needs bazookas (own or allied) and 2+ enemy tanks', () => {
    const noTanks = (m: CustomMap) => { m.garrisons = m.garrisons.filter(q => !q.men.some(u => u.k === 'tank' || u.k === 'ltank')); m.olive = []; m.waves = [] }
    expect(ribbonsOf(m => { noTanks(m); tanks(1)(m) })).not.toContain('buster')
    expect(ribbonsOf(m => { noTanks(m); tanks(2)(m) })).toContain('buster')
    expect(ribbonsOf(m => { noTanks(m); tanks(2)(m); m.roster = [{ id: 'rifles', start: true }, { id: 'tank' }] })).not.toContain('buster')
    expect(ribbonsOf(m => { noTanks(m); tanks(2)(m); m.roster = [{ id: 'rifles', start: true }]; m.garrisons.push({ name: 'Hatchet', key: 'H', ally: true, men: [{ k: 'bazooka', x: 400, y: 800 }] }) })).toContain('buster')
  })
})

describe('Tank buster count', () => {
  it("counts khaki rockets killing olive tanks, not olive rockets killing khaki tanks", () => {
    const a = arena(); const t = place(a, 'khaki', ['tank'], 450, 400); t.members[0].hp = 1
    place(a, 'olive', ['bazooka', 'bazooka'], 430, 250)
    run(a, 20)
    expect(t.members[0].alive).toBe(false)
    expect(a.stats.bazookaTankKills).toBe(0)
    const b = arena(); const o = place(b, 'olive', ['tank'], 450, 250); o.members[0].hp = 1
    place(b, 'khaki', ['bazooka', 'bazooka'], 430, 400)
    run(b, 20)
    expect(o.members[0].alive).toBe(false)
    expect(b.stats.bazookaTankKills).toBe(1)
  })
})
