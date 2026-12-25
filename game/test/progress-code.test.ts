// Backing up campaign progress: a code you copy out and paste back in on another device.
// Whatever is pasted is untrusted, so these rules also cover bad and hostile input.
import { keepApart } from '../src/ui/pack'
import { describe, expect, it } from 'vitest'
import { applyProgress, clearProgress, CODE_MAX, CODE_PREFIX, exportCode, parseCode, readProgress, type Store } from '../src/sim/progress-code'

const store = (init: Record<string, string> = {}): Store & { m: Map<string, string> } => {
  const m = new Map(Object.entries(init))
  return { m, get length() { return m.size }, key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k) }
}
const enc = (o: unknown) => CODE_PREFIX + btoa(JSON.stringify(o))
const win = JSON.stringify({ won: true, speed: 3, carnage: 2, thrift: 1, ribbons: ['a', 'b'] })

describe('Progress backup code', () => {
  it('a code carries every mission result and the tips seen, and nothing else on the device', () => {
    const s = store({ 'kao2-best-sandbox': win, 'kao2-best-frost': JSON.stringify({ speed: 1 }), 'kao2-tips': '{"flare":1}', 'kao-sharp': 'fast', 'kao2-maplab': '{"big":1}' })
    const p = readProgress(s)
    expect(Object.keys(p.best).sort()).toEqual(['frost', 'sandbox'])
    expect(p.tips).toEqual({ flare: 1 })
    expect(JSON.stringify(p)).not.toContain('maplab')
  })
  it('restoring a code on a blank device gives back the same results', () => {
    const a = store({ 'kao2-best-sandbox': win, 'kao2-tips': '{"flare":1}', 'kao2-films': '["mud"]' }), b = store()
    const r = parseCode(exportCode(a))
    expect(r.ok && r.missions).toBe(1)
    if (r.ok) applyProgress(b, r.progress)
    expect(readProgress(b)).toEqual(readProgress(a))
    expect(readProgress(b).films).toEqual(['mud'])
  })
  it('a code from before defeat films were kept leaves the ones on this device alone, and odd film names are dropped', () => {
    const s = store({ 'kao2-films': '["mud"]' }), old = parseCode(enc({ v: 1, best: {} }))
    if (old.ok) applyProgress(s, old.progress)
    expect(readProgress(s).films).toEqual(['mud'])
    const odd = parseCode(enc({ v: 1, best: {}, films: ['snow', '<img>', 7, 'snow'] }))
    expect(odd.ok && odd.progress.films).toEqual(['snow'])
  })
  it('restoring replaces this device\'s results: old ones go, and settings are left alone', () => {
    const s = store({ 'kao2-best-old': win, 'kao-sharp': 'fast' })
    const r = parseCode(exportCode(store({ 'kao2-best-new': win })))
    if (r.ok) applyProgress(s, r.progress)
    expect(Object.keys(readProgress(s).best)).toEqual(['new'])
    expect(s.getItem('kao-sharp')).toBe('fast')
  })
  it('pasting with stray spaces or line breaks still works', () => {
    const code = exportCode(store({ 'kao2-best-x': win }))
    expect(parseCode(`  ${code.slice(0, 20)}\n${code.slice(20)} \n`).ok).toBe(true)
  })
  it('bad input is turned away without crashing: empty, not a code, damaged, too big', () => {
    expect(parseCode('')).toEqual({ ok: false, why: 'empty' })
    expect(parseCode('hello')).toEqual({ ok: false, why: 'notCode' })
    expect(parseCode(CODE_PREFIX + '!!!not base64')).toEqual({ ok: false, why: 'broken' })
    expect(parseCode(enc({ v: 2, best: {} }))).toEqual({ ok: false, why: 'broken' })
    expect(parseCode(enc('x'))).toEqual({ ok: false, why: 'broken' })
    expect(parseCode(CODE_PREFIX + 'A'.repeat(CODE_MAX))).toEqual({ ok: false, why: 'notCode' })
  })
  it('only plain results get through: medal ranks 0-3, a win flag, short ribbon names; names and values that could do harm are dropped', () => {
    const r = parseCode(enc({ v: 1, best: {
      good: { won: true, speed: 3, carnage: 9, thrift: -1, evil: '<img onerror=x>', ribbons: ['ok', '<b>', 5] },
      '../etc': { speed: 1 }, '__proto__': { speed: 1 }, junk: 'text', empty: { speed: 7 },
    }, tips: { flare: 1, '<x>': 1 } }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.progress.best).toEqual({ good: { won: true, speed: 3, ribbons: ['ok'] } })
    expect(r.progress.tips).toEqual({ flare: 1 })
    expect(Object.getPrototypeOf(r.progress.best)).toBe(Object.prototype)
  })
  it('a broken saved entry on the device is skipped, not fatal', () => {
    expect(readProgress(store({ 'kao2-best-a': '{nope', 'kao2-best-b': win })).best).toHaveProperty('b')
  })

  it('clearing wipes results, tips, kept battles and skirmish picks, and leaves settings and lab drafts alone', () => {
    const s = store({ 'kao2-best-a': win, 'kao2-best-b': win, 'kao2-tips': '{"flare":1}', 'kao2-films': '["mud"]', 'kao2-theater': '[]', 'kao2-skirmish': '{}', 'kao-sharp': 'fast', 'kao2-maplab': '{"big":1}', 'kao2-campaignlab': '{}', 'kao2-plans': '{}', 'kao2-replays': '{}' })
    expect(clearProgress(s)).toBe(2)
    expect([...s.m.keys()].sort()).toEqual(['kao-sharp', 'kao2-campaignlab', 'kao2-maplab', 'kao2-plans', 'kao2-replays'])
    expect(readProgress(s)).toEqual({ best: {}, tips: {}, films: [] })
    expect(clearProgress(s)).toBe(0)
  })

  it('in a pack, clearing and backing up reach that pack\'s own saves, and never the army men game\'s or another pack\'s', () => {
    const s = store({ 'kao@cobalt:kao2-best-a': win, 'kao@cobalt:kao2-tips': '{"flare":1}', 'kao@cobalt:kao-sharp': 'fast', 'kao2-best-army': win, 'kao@scifi:kao2-best-b': win })
    keepApart(s, 'cobalt')
    expect(Object.keys(readProgress(s).best)).toEqual(['a'])
    const code = parseCode(exportCode(s))
    expect(code.ok && code.missions).toBe(1)
    expect(clearProgress(s)).toBe(1)
    expect([...s.m.keys()].sort()).toEqual(['kao2-best-army', 'kao@cobalt:kao-sharp', 'kao@scifi:kao2-best-b'])
    if (code.ok) applyProgress(s, code.progress)
    expect(s.m.has('kao@cobalt:kao2-best-a')).toBe(true)
  })
})
