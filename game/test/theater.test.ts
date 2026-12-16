// The Theater: the last few battles on this device, kept to watch back from the operations screen.
// These rules use made-up replays, never Matt's maps.
import { describe, expect, it } from 'vitest'
import type { Replay } from '../src/sim/replay'
import { battleCode, importBattle, keepTheater, readBattleCode, setPinned, theaterList, theaterRows, THEATER_MAX, THEATER_KEY } from '../src/sim/theater'

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } } }
const game = (id: string, result: Replay['result'] = 'win', extra = ''): Replay => ({
  v: 1, id, map: 'c-x', mapName: 'Operation ' + id, who: 'You', seed: 1, powers: [], saved: 1000, result, time: 120, log: [],
  mapData: { id: 'c-x', name: 'x', pad: extra } as any, stats: 'x', code: 'dev',
})

describe('Theater', () => {
  it('keeps the last 5 battles, newest first, whether won, lost or left early', () => {
    const s = mem()
    expect(THEATER_MAX).toBe(5)
    ;(['a', 'b', 'c', 'd', 'e', 'f', 'g'] as const).forEach((id, i) => keepTheater(game(id, (['win', 'lose', 'unfinished'] as const)[i % 3]), s))
    expect(theaterList(s).map(r => r.id)).toEqual(['g', 'f', 'e', 'd', 'c'])
    expect(theaterRows(theaterList(s)).map(r => r.result)).toEqual(['win', 'unfinished', 'lose', 'win', 'unfinished'])
  })
  it('keeping the same battle twice lists it once', () => {
    const s = mem(); keepTheater(game('a'), s); keepTheater(game('b'), s); keepTheater(game('a'), s)
    expect(theaterList(s).map(r => r.id)).toEqual(['a', 'b'])
  })
  it('when the browser is short of room the oldest battles go first, the new one stays', () => {
    const m = new Map<string, string>(), s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (v.length > 5000) throw new Error('quota'); m.set(k, v) } }
    for (const id of ['a', 'b', 'c']) keepTheater(game(id, 'win', 'x'.repeat(1500)), s)
    expect(theaterList(s).map(r => r.id)).toEqual(['c', 'b', 'a'].slice(0, theaterList(s).length))
    expect(theaterList(s)[0].id).toBe('c')
    expect(theaterList(s).length).toBeLessThan(3)
  })
  it('a damaged or empty store gives an empty list, never an error', () => {
    const s = mem(); expect(theaterList(s)).toEqual([]); s.setItem(THEATER_KEY, '{nope'); expect(theaterList(s)).toEqual([])
    s.setItem(THEATER_KEY, JSON.stringify([{ v: 1 }, null, 3])); expect(theaterList(s)).toEqual([])
  })
  it('a battle played on other game numbers is marked old but still listed', () => {
    const s = mem(); keepTheater({ ...game('a'), stats: 'other' }, s)
    expect(theaterRows(theaterList(s))[0].old).toBe(true)
  })
})

describe('Theater: pinning and codes', () => {
  it('a pinned battle stays when newer ones push the rest off', () => {
    const s = mem(); keepTheater(game('keep'), s); setPinned('keep', true, s)
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) keepTheater(game(id), s)
    const ids = theaterList(s).map(r => r.id)
    expect(ids).toContain('keep'); expect(ids.length).toBe(THEATER_MAX + 1)
    expect(theaterRows(theaterList(s)).find(r => r.id === 'keep')!.pin).toBe(true)
  })
  it('unpinning lets it age out again', () => {
    const s = mem(); keepTheater(game('keep'), s); setPinned('keep', true, s); setPinned('keep', false, s)
    for (const id of ['a', 'b', 'c', 'd', 'e']) keepTheater(game(id), s)
    expect(theaterList(s).map(r => r.id)).not.toContain('keep')
  })
  it('a battle copied out as a code comes back the same, pinned', async () => {
    const code = await battleCode({ ...game('x'), log: [[3, { c: 'post', id: 'p' }]] })
    expect(code.startsWith('KAO-BATTLE1:')).toBe(true)
    const back = await readBattleCode('  ' + code.replace(/(.{40})/g, '$1\n') + ' ')
    expect(back.ok).toBe(true)
    const s = mem(); if (back.ok) expect(importBattle(back.battle, s)).toBe(true)
    expect(theaterList(s)[0]).toMatchObject({ id: 'x', pin: 1, log: [[3, { c: 'post', id: 'p' }]] })
  })
  it('a wrong or damaged code is refused, not crashed on', async () => {
    expect(await readBattleCode('hello')).toEqual({ ok: false, why: 'notCode' })
    expect(await readBattleCode('KAO-BATTLE1:AAAA')).toEqual({ ok: false, why: 'broken' })
  })
})
