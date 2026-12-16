// The ending: which mission plays it. The finale is whichever slot Matt flags in the campaign lab; nothing is hardcoded to a mission.
import { describe, expect, it } from 'vitest'
import type { Campaign } from '../src/data/briefings'
import { finaleId } from '../src/sim/campaign'

describe('The ending: when it plays', () => {
  const C: Campaign[] = [
    { tab: 'A', title: '', line: '', slots: [{ mission: 'm1', where: '' }, { plan: 'later' }] },
    { tab: 'B', title: '', line: '', slots: [{ mission: 'm2', where: '' }, { mission: 'm3', where: '', finale: true }] },
  ]
  it('only the slot flagged as the finale plays it when won', () => { expect(finaleId(C)).toBe('m3') })
  it('with no flag in the campaign, no mission plays the ending (the last slot is not assumed)', () => {
    expect(finaleId([{ tab: 'A', title: '', line: '', slots: [{ mission: 'm1', where: '' }] }])).toBeNull()
  })
})
