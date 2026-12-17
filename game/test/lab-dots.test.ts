// The unit lab marks a card or tab with a dot when something differs from the game.
// Untouched, nothing may carry one: units that ship with their own map icon or look must not look "changed".
import { describe, expect, it } from 'vitest'
import { STATS } from '../src/data/stats'
import { ARMY, countLook, lookChanged, lookDiff } from '../src/look-panel'

describe('Unit lab: marks for changed settings', () => {
  it('an untouched lab shows no changes in looks, for the Army look or any unit', () => {
    expect(lookChanged(ARMY)).toBe(false)
    for (const id of Object.keys(STATS.units)) expect(lookChanged(id), id).toBe(false)
    expect(countLook(lookDiff())).toBe(0)
  })
})
