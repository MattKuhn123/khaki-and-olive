// The films the Theater offers: each chapter's opening and each ground's film after a lost battle. Pure rules (no
// browser; main.ts hands it the storage).
// - a chapter's opening opens with that chapter, so nothing gives away what is still to come;
// - the film that ends the campaign opens once the campaign's last battle is won;
// - a lost battle's film opens the first time you lose on its ground, whatever the mission, skirmish included.
import type { Campaign } from '../data/briefings'
import { finaleId, type Lock } from './campaign'

/** chapter: the one it belongs to (0 = the first), or -1. */
export interface FilmRow { id: string; chapter: number; open: boolean }
/** victory: whether the film that ends the campaign may be watched; null = no battle is marked as the last one. */
export interface FilmList { openings: FilmRow[]; losses: FilmRow[]; victory: { open: boolean } | null }

/** films: ids that exist (data/cinematics.ts); grounds: those with a losing film; lostOn: whether a battle was lost on that ground; groundOf: a mission's ground; won: whether a mission has been won. */
export function filmList(campaigns: Campaign[], chapters: Lock[], films: string[], grounds: string[], lostOn: (ground: string) => boolean, groundOf: (mission: string) => string | undefined, won: (mission: string) => boolean): FilmList {
  const openings = campaigns.flatMap((c, i) => (c.opening && films.includes(c.opening) ? [{ id: c.opening, chapter: i, open: chapters[i] === 'open' }] : []))
  const losses = grounds.map(g => ({ id: g, chapter: campaigns.findIndex(c => c.slots.some(s => 'mission' in s && groundOf(s.mission) === g)), open: lostOn(g) }))
  // in the order you meet them
  const last = (r: FilmRow) => (r.chapter < 0 ? campaigns.length : r.chapter)
  const finale = finaleId(campaigns)
  return { openings, victory: finale ? { open: won(finale) } : null, losses: losses.sort((a, b) => last(a) - last(b)) }
}

// ---- the grounds you have lost on, kept on this device ----
export const FILMS_KEY = 'kao2-films'
type Store = Pick<Storage, 'getItem' | 'setItem'>
const GROUND = /^[A-Za-z0-9_-]{1,40}$/
/** Only plain ground names get through (a backup code is untrusted). */
export const cleanGrounds = (raw: unknown): string[] => (Array.isArray(raw) ? [...new Set(raw.filter((g): g is string => typeof g === 'string' && GROUND.test(g)))].slice(0, 40) : [])
export function lostGrounds(store: Pick<Storage, 'getItem'>): string[] {
  try { return cleanGrounds(JSON.parse(store.getItem(FILMS_KEY) || '[]')) } catch (_) { return [] }
}
/** Remember a defeat on a ground. */
export function keepLoss(ground: string, store: Store): void {
  const l = lostGrounds(store)
  if (!l.includes(ground)) try { store.setItem(FILMS_KEY, JSON.stringify([...l, ground])) } catch (_) { /* */ }
}
