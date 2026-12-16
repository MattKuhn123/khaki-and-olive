// The Theater: the last few battles played on this device (operations and skirmish, won, lost or left early),
// kept as replays (see replay.ts) so they can be watched back from the main menu. Kept apart from the map
// lab's own saved games. Newest first; of the unpinned ones only the last few stay. A pinned battle (★) is
// kept for good, and any battle can be copied out as a code and pasted back in, here or on another device.
import { replayDrift, type Replay } from './replay'

export const THEATER_KEY = 'kao2-theater'
/** how many unpinned battles the Theater keeps */
export const THEATER_MAX = 5
/** how many pinned battles it keeps */
export const THEATER_PINS = 20

export type Kept = Replay & { pin?: 1 }
type Store = Pick<Storage, 'getItem' | 'setItem'>
const sound = (r: any): r is Kept => !!r && r.v === 1 && !!r.mapData && Array.isArray(r.log) && typeof r.id === 'string'
/** pinned first would hide the newest, so the list keeps battle order: newest first */
function trim(l: Kept[]): Kept[] {
  let un = 0, pn = 0
  return l.filter(r => (r.pin ? ++pn <= THEATER_PINS : ++un <= THEATER_MAX))
}
export function theaterList(store: Store = localStorage): Kept[] {
  try { const l = JSON.parse(store.getItem(THEATER_KEY) || '[]'); return Array.isArray(l) ? trim(l.filter(sound)) : [] } catch (_) { return [] }
}
/** Save the list. If the browser is short of room the oldest unpinned battles go first, then the oldest pinned. */
function put(list: Kept[], store: Store): boolean {
  let keep = trim(list)
  while (keep.length) {
    try { store.setItem(THEATER_KEY, JSON.stringify(keep)); return true } catch (_) {
      const i = keep.map(r => !r.pin).lastIndexOf(true)
      keep = i >= 0 ? keep.filter((_, j) => j !== i) : keep.slice(0, -1)
    }
  }
  return false
}
/** Keep a battle (it is new, so unpinned). */
export function keepTheater(r: Replay, store: Store = localStorage): void {
  put([r, ...theaterList(store).filter(o => o.id !== r.id)], store)
}
/** Pin a battle so it stays, or let it go back to the rolling list. */
export function setPinned(id: string, on: boolean, store: Store = localStorage): boolean {
  const l = theaterList(store), r = l.find(o => o.id === id); if (!r) return false
  if (on) r.pin = 1; else delete r.pin
  return put(l, store) && theaterList(store).some(o => o.id === id)
}

export interface TheaterRow { id: string; name: string; result: Replay['result']; time: number; saved: number; old: boolean; pin: boolean }
/** One line per kept battle, for the list. `old`: the game has changed since, so it may not play out the same. */
export function theaterRows(list: Kept[]): TheaterRow[] {
  return list.map(r => { const d = replayDrift(r); return { id: r.id, name: r.mapName, result: r.result, time: r.time, saved: r.saved, old: d.numbers || d.code, pin: !!r.pin } })
}

// ---- a battle as a code to copy out and paste in ----
const HEAD = 'KAO-BATTLE1:'
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s) }
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
async function pipe(data: Uint8Array, t: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const w = t.writable.getWriter(); w.write(data as any).catch(() => {}); w.close().catch(() => {})
  return new Uint8Array(await new Response(t.readable).arrayBuffer())
}
export async function battleCode(r: Replay): Promise<string> {
  const { pin, ...plain } = r as Kept; void pin
  return HEAD + b64(await pipe(new TextEncoder().encode(JSON.stringify(plain)), new CompressionStream('deflate')))
}
/** The battle in a pasted code, or why not: 'notCode' (not one of ours) or 'broken' (damaged). */
export async function readBattleCode(text: string): Promise<{ ok: true; battle: Replay } | { ok: false; why: 'notCode' | 'broken' }> {
  const t = text.trim().replace(/\s+/g, '')
  if (!t.startsWith(HEAD)) return { ok: false, why: 'notCode' }
  try {
    const r = JSON.parse(new TextDecoder().decode(await pipe(unb64(t.slice(HEAD.length)), new DecompressionStream('deflate'))))
    return sound(r) ? { ok: true, battle: r } : { ok: false, why: 'broken' }
  } catch (_) { return { ok: false, why: 'broken' } }
}
/** Add a pasted battle, pinned so it stays. A battle already here is just pinned. */
export function importBattle(r: Replay, store: Store = localStorage): boolean {
  const l = theaterList(store).filter(o => o.id !== r.id)
  const k: Kept = { ...r, pin: 1 }
  return put([k, ...l], store) && theaterList(store).some(o => o.id === r.id)
}
