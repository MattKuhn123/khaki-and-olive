// The Medal room lists every medal and commendation an operation offers, earned or not, from what this device saved.
import { describe, expect, it } from 'vitest'
import { medalRoom } from '../src/sim/medal-room'

const T = { speed: [150, 240], carnage: [900, 600, 300], thrift: [0, 1, 3] }
const M = [{ id: 'a', name: 'Operation A', sub: '', ribbons: ['buster', 'road'], medals: T }, { id: 'b', name: 'Operation B', sub: '', ribbons: ['convoy'], medals: T }]

describe('Medal room', () => {
  it('shows every medal and ribbon an operation offers, earned or not', () => {
    const r = medalRoom(M, () => ({}))
    expect(r.medalsAll).toBe(6); expect(r.ribbonsAll).toBe(3)
    expect(r.medalsOn).toBe(0); expect(r.ribbonsOn).toBe(0)
  })
  it('counts a medal of any rank as earned, and keeps the rank for the disc', () => {
    const r = medalRoom(M, id => id === 'a' ? { speed: 3, carnage: 1, thrift: 0, ribbons: ['road'] } : {})
    expect(r.rows[0].medals).toEqual([3, 1, 0]); expect(r.medalsOn).toBe(2)
    expect(r.rows[0].ribbons.map(x => x.on)).toEqual([false, true]); expect(r.ribbonsOn).toBe(1)
  })
  it('a ribbon a mission does not offer is not counted, and every ribbon id has a name', () => {
    const r = medalRoom(M, () => ({ ribbons: ['bridge'] }))
    expect(r.ribbonsOn).toBe(0)
    for (const x of r.rows.flatMap(w => w.ribbons)) expect(x.name.length).toBeGreaterThan(0)
  })
  it('says how each medal and ribbon is earned: the next goal for a medal, the how-to for a ribbon', () => {
    const r = medalRoom(M, id => id === 'a' ? { speed: 3, carnage: 1, thrift: 0 } : {})
    expect(r.rows[0].goals[0]).toBe('Top marks')
    expect(r.rows[0].goals[1]).toContain('600')
    expect(r.rows[0].goals[2]).toContain('3')
    expect(r.rows[1].goals[0]).toBe('Win to earn it')
    expect(r.rows[0].ribbons.map(x => x.how).every(h => h.length > 0)).toBe(true)
  })
})
