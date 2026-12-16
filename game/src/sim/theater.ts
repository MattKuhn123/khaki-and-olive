// The Theater: the last few battles played on this device (operations and skirmish, won, lost or left early),
// kept as replays (see replay.ts) so they can be watched back from the main menu. Kept apart from the map
// lab's own saved games. Newest first; only the last few stay. To keep one longer, copy it out as a code and
// paste it back in later, here or on another device.
import { replayDrift, type Replay } from './replay'

export const THEATER_KEY = 'kao2-theater'
/** how many battles the Theater keeps */
export const THEATER_MAX = 5

type Store = Pick<Storage, 'getItem' | 'setItem'>
const sound = (r: any): r is Replay => !!r && r.v === 1 && !!r.mapData && Array.isArray(r.log) && typeof r.id === 'string'
export function theaterList(store: Store = localStorage): Replay[] {
  try { const l = JSON.parse(store.getItem(THEATER_KEY) || '[]'); return Array.isArray(l) ? l.filter(sound).slice(0, THEATER_MAX) : [] } catch (_) { return [] }
}
/** Save the list. If the browser is short of room the oldest battles go first. */
function put(list: Replay[], store: Store): boolean {
  let keep = list.slice(0, THEATER_MAX)
  while (keep.length) { try { store.setItem(THEATER_KEY, JSON.stringify(keep)); return true } catch (_) { keep = keep.slice(0, -1) } }
  return false
}
/** Keep a battle (the newest goes first, the oldest drops off). */
export function keepTheater(r: Replay, store: Store = localStorage): void {
  put([r, ...theaterList(store).filter(o => o.id !== r.id)], store)
}

export interface TheaterRow { id: string; name: string; result: Replay['result']; time: number; saved: number; old: boolean }
/** One line per kept battle, for the list. `old`: the game has changed since, so it may not play out the same. */
export function theaterRows(list: Replay[]): TheaterRow[] {
  return list.map(r => { const d = replayDrift(r); return { id: r.id, name: r.mapName, result: r.result, time: r.time, saved: r.saved, old: d.numbers || d.code } })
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
  return HEAD + b64(await pipe(new TextEncoder().encode(JSON.stringify(r)), new CompressionStream('deflate')))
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
/** Add a pasted battle as the newest one. */
export function importBattle(r: Replay, store: Store = localStorage): boolean {
  const l = theaterList(store).filter(o => o.id !== r.id)
  return put([r, ...l], store) && theaterList(store).some(o => o.id === r.id)
}
