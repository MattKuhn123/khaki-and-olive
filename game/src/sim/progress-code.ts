// Backing up campaign progress: turn what this device remembers (medals, wins, ribbons, tips already seen, defeat films earned)
// into one short code to copy, and read such a code back safely on another device. Pure rules (no browser);
// main.ts hands it the storage. Anything pasted is untrusted: only known keys and plain values survive.
import { cleanGrounds, FILMS_KEY, lostGrounds } from './films'

export const CODE_PREFIX = 'KAO1:'
/** A code bigger than this is not ours (a real one with every mission is a few KB). */
export const CODE_MAX = 60_000
const BEST = 'kao2-best-', TIPS = 'kao2-tips'
const ID = /^[A-Za-z0-9_-]{1,64}$/
const RIBBON = /^[A-Za-z0-9_-]{1,40}$/

export interface Progress { best: Record<string, Record<string, unknown>>; tips: Record<string, 1>; /** grounds lost on, which open their films; missing in codes from before that was kept */ films?: string[] }
export interface Store { length: number; key(i: number): string | null; getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

const enc = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)))
const dec = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)))

/** One mission's saved result, cleaned: medal ranks 0-3, a win flag, ribbon names. Anything else is dropped. */
export function cleanBest(raw: any): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const o: Record<string, unknown> = {}
  for (const k of ['speed', 'carnage', 'thrift']) if (Number.isInteger(raw[k]) && raw[k] >= 0 && raw[k] <= 3) o[k] = raw[k]
  if (raw.won === true) o.won = true
  if (Array.isArray(raw.ribbons)) o.ribbons = raw.ribbons.filter((r: unknown) => typeof r === 'string' && RIBBON.test(r)).slice(0, 40)
  return Object.keys(o).length ? o : null
}

export function readProgress(s: Store): Progress {
  const p: Progress = { best: {}, tips: {}, films: lostGrounds(s) }
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i)
    if (!k?.startsWith(BEST)) continue
    const id = k.slice(BEST.length)
    try { const b = cleanBest(JSON.parse(s.getItem(k) || 'null')); if (ID.test(id) && b) p.best[id] = b } catch (_) { /* skip a broken entry */ }
  }
  try {
    const t = JSON.parse(s.getItem(TIPS) || '{}')
    if (t && typeof t === 'object') for (const k of Object.keys(t)) if (ID.test(k) && t[k]) p.tips[k] = 1
  } catch (_) { /* */ }
  return p
}

export function exportCode(s: Store): string { return CODE_PREFIX + enc(JSON.stringify({ v: 1, ...readProgress(s) })) }

export type Parsed = { ok: true; progress: Progress; missions: number } | { ok: false; why: 'empty' | 'notCode' | 'broken' }

/** Reads a pasted code. Never throws; a bad code is just `ok: false`. */
export function parseCode(text: string): Parsed {
  const t = (text || '').trim().replace(/\s+/g, '')
  if (!t) return { ok: false, why: 'empty' }
  if (!t.startsWith(CODE_PREFIX) || t.length > CODE_MAX) return { ok: false, why: 'notCode' }
  let d: any
  try { d = JSON.parse(dec(t.slice(CODE_PREFIX.length))) } catch (_) { return { ok: false, why: 'broken' } }
  if (!d || d.v !== 1 || typeof d.best !== 'object' || !d.best) return { ok: false, why: 'broken' }
  const progress: Progress = { best: {}, tips: {} }
  for (const id of Object.keys(d.best)) { const b = ID.test(id) ? cleanBest(d.best[id]) : null; if (b) progress.best[id] = b }
  if (d.tips && typeof d.tips === 'object') for (const k of Object.keys(d.tips)) if (ID.test(k) && d.tips[k]) progress.tips[k] = 1
  if (d.films) progress.films = cleanGrounds(d.films)
  return { ok: true, progress, missions: Object.keys(progress.best).length }
}

/** Replaces this device's progress with the code's: old results go, the code's come in. Settings are left alone. */
export function applyProgress(s: Store, p: Progress): void {
  const old: string[] = []
  for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k?.startsWith(BEST)) old.push(k) }
  for (const k of old) s.removeItem(k)
  for (const id of Object.keys(p.best)) s.setItem(BEST + id, JSON.stringify(p.best[id]))
  s.setItem(TIPS, JSON.stringify(p.tips))
  if (p.films) s.setItem(FILMS_KEY, JSON.stringify(p.films))
}

/** Everything the player earned on this device: results, tips seen, defeat films, kept battles, skirmish picks. Settings, sound and every lab's drafts are not touched. */
const WIPE_KEYS = [TIPS, FILMS_KEY, 'kao2-theater', 'kao2-skirmish']
/** Wipes this device's progress; returns how many missions' results went. */
export function clearProgress(s: Store): number {
  const gone: string[] = []
  for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && (k.startsWith(BEST) || WIPE_KEYS.includes(k))) gone.push(k) }
  for (const k of gone) s.removeItem(k)
  return gone.filter(k => k.startsWith(BEST)).length
}
