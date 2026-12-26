// A squad sent away from a fight goes, whatever it fights with; sent forward it still stops to shoot (src/sim/pull-back.ts).
import { describe, expect, it } from 'vitest'
import type { UnitKind } from '../src/data/stats'
import { centroid } from '../src/sim/sim'
import { arena, place, run } from './helpers'

/** Two men meet an enemy who holds his ground. A few seconds in they are sent to `y`. How far down the map they got, in px. */
function sent(kind: UnitKind, foe: UnitKind, y: number, seed: number) {
  const s = arena({ seed }), k = place(s, 'khaki', [kind, kind], 440, 480), o = place(s, 'olive', [foe], 450, 120)
  for (const u of [...k.members, ...o.members]) u.hp = u.maxHp = 1e6 // nobody falls: this is about their feet
  s.spotOrder(k, 450, 120, 60, undefined, true)
  while (!k.members.some(u => u.lastFired > 0) && s.t < 40) s.tick()
  run(s, 2); const from = centroid(k.members).y, shots = Math.max(...k.members.map(u => u.lastFired))
  s.spotOrder(k, 450, y, 60, undefined, true); run(s, 5)
  return { back: centroid(k.members).y - from, shotAgain: Math.max(...k.members.map(u => u.lastFired)) > shots + 0.5 }
}

describe('Pulling back', () => {
  for (const kind of ['mg', 'bazooka', 'rifle'] as UnitKind[]) it(`${kind}: sent to a spot behind them, they go`, () => {
    for (const seed of [1, 2, 3]) expect(sent(kind, 'rifle', 590, seed).back).toBeGreaterThan(70)
  })
  it('a machine gun crew holds its fire while it leaves, and still stops to shoot when sent forward', () => {
    expect(sent('mg', 'rifle', 590, 1).shotAgain).toBe(false)
    const on = sent('mg', 'rifle', 120, 1); expect(on.shotAgain).toBe(true); expect(Math.abs(on.back)).toBeLessThan(40)
  })
})
