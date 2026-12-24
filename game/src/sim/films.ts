// The films the Theater offers: each chapter's opening and each ground's film after a lost battle. Pure rules (no
// browser). A film can be watched once its chapter is open, so nothing gives away what is still to come:
// - a chapter's opening opens with that chapter;
// - a lost battle's film opens with the first chapter that fights on its ground (one no chapter fights on is open).
import type { Campaign } from '../data/briefings'
import type { Lock } from './campaign'

/** chapter: the one it belongs to (0 = the first), or -1. */
export interface FilmRow { id: string; chapter: number; open: boolean }
export interface FilmList { openings: FilmRow[]; losses: FilmRow[] }

/** films: ids that exist (data/cinematics.ts); grounds: those with a losing film; groundOf: a mission's ground. */
export function filmList(campaigns: Campaign[], chapters: Lock[], films: string[], grounds: string[], groundOf: (mission: string) => string | undefined): FilmList {
  const row = (id: string, chapter: number): FilmRow => ({ id, chapter, open: chapter < 0 || chapters[chapter] === 'open' })
  const openings = campaigns.flatMap((c, i) => (c.opening && films.includes(c.opening) ? [row(c.opening, i)] : []))
  const losses = grounds.map(g => row(g, campaigns.findIndex(c => c.slots.some(s => 'mission' in s && groundOf(s.mission) === g))))
  // in the order you meet them
  const last = (r: FilmRow) => (r.chapter < 0 ? campaigns.length : r.chapter)
  return { openings, losses: losses.sort((a, b) => last(a) - last(b)) }
}
