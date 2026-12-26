// The hills on a Skirmish map (and, at the end, thick woods where a game has them): a few with a job, the rest scattered. They are the last thing put on a map
// and have their own dice, so nothing else on it moves; and nobody is ever blocked by a hill.
import type { CustomMap } from '../data/maps'
import { STATS } from '../data/stats'
import { dist, segPointDist, segRect, type Pt } from '../sim/geom'
import { inPoly } from '../sim/world'

const GAP = 38 // flat ground left between two hills

function lineDist(p: Pt, pts: Pt[], loop = false) {
  let d = Infinity
  for (let i = loop ? 0 : 1; i < pts.length; i++) { const a = pts[(i || pts.length) - 1], b = pts[i]; d = Math.min(d, segPointDist(a.x, a.y, b.x, b.y, p.x, p.y)) }
  return d
}
const box = (o: { x: number; y: number; w?: number; h?: number; r?: number }) => (o.w ? { x: o.x, y: o.y, w: o.w, h: o.h ?? 0 } : { x: o.x - (o.r ?? 0), y: o.y - (o.r ?? 0), w: 2 * (o.r ?? 0), h: 2 * (o.r ?? 0) })
const boxDist = (p: Pt, b: { x: number; y: number; w: number; h: number }) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h))

export const skirmishHills = (m: CustomMap, r: () => number) => patches(m, r, STATS.highGround.skirmish[m.biome], true, 0)
/** Thick woods: nobody gets through them, so they are scattered well clear of everything. */
export const skirmishWoods = (m: CustomMap, r: () => number, want: number) => patches(m, r, want, false, 55)

/** jobs: some of them where high ground helps most; pad: more room round each than a hill needs. */
function patches(m: CustomMap, r: () => number, want: number, jobs: boolean, pad: number): Pt[][] {
  const { w: W, h: H } = m.size, hills: Pt[][] = []
  if (!want) return hills
  const solid = m.obstacles.filter(o => o.k !== 'rock' && o.k !== 'scrub').map(o => box(o))
  const stops = m.obstacles.filter(o => o.k === 'bld').map(o => box(o))
  // what no hill may cover, each with the room it needs
  const spots: { p: Pt; r: number }[] = [
    ...[...m.points, ...m.goal.targets].map(p => ({ p, r: 75 })), ...m.entries.map(p => ({ p, r: 50 })), ...m.crossings.map(c => ({ p: c, r: c.r + 40 })),
    ...m.garrisons.flatMap(g => g.men).map(p => ({ p, r: 24 })), // the enemy never starts up on one
  ]
  const lines = m.lines.map(l => ({ pts: l.pts, r: l.k === 'cliff' ? STATS.highGround.clifftop + 28 : l.k === 'road' ? l.w / 2 + 8 : l.w / 2 + 26 }))
  const open = (p: Pt) => p.x > -60 && p.y > -60 && p.x < W + 60 && p.y < H + 60 && boxDist(p, m.tape) > 24 + pad
    && spots.every(s => dist(s.p, p) > s.r + pad) && solid.every(b => boxDist(p, b) > 14 + pad) && lines.every(l => lineDist(p, l.pts) > l.r + pad)
    && m.areas.every(a => !inPoly(p, a.pts) && lineDist(p, a.pts, true) > 20 + pad)
  const outline = (c: Pt, R: number): Pt[] => {
    const n = 9 + Math.floor(r() * 3), a0 = r() * 6.283, tilt = (r() - 0.5) * 0.7, flat = 0.6 + r() * 0.2
    return Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.283, q = R * (0.82 + r() * 0.32), x = Math.cos(a) * q, y = Math.sin(a) * q * flat; return { x: Math.round(c.x + x * Math.cos(tilt) - y * Math.sin(tilt)), y: Math.round(c.y + x * Math.sin(tilt) + y * Math.cos(tilt)) } })
  }
  const fits = (c: Pt, pts: Pt[]) => {
    if (c.x < 0 || c.y < 0 || c.x > W || c.y > H || !open(c) || !pts.every(open)) return false
    if (!pts.every((p, i) => { const q = pts[(i + 1) % pts.length]; return open({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }) && open({ x: (p.x + c.x) / 2, y: (p.y + c.y) / 2 }) })) return false
    // nothing small may sit whole inside the outline, between the dots checked above
    if (spots.some(s => inPoly(s.p, pts)) || solid.some(b => inPoly({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, pts)) || [...m.lines, ...m.areas].some(l => l.pts.some(p => inPoly(p, pts)))) return false
    return hills.every(h => h.every(p => lineDist(p, pts, true) > GAP + pad && !inPoly(p, pts)) && pts.every(p => lineDist(p, h, true) > GAP + pad))
  }

  // ---- hills with a job: from up there a rifle (or a bow, in a game without rifles) reaches a guarded place from further off than its guards can
  // shoot back; or it covers a crossing, or the way the enemy comes at a start that must be held
  const base = m.points.find(p => p.base) ?? { x: W / 2, y: H / 2 }, rifle = (STATS.weapons.rifle ?? STATS.weapons[STATS.units.mg.weapon]).range, up = rifle * STATS.highGround.reach
  const useful = !jobs ? [] : [
    ...[...m.points.filter(p => !p.base), ...m.goal.targets].map(at => ({ at: at as Pt, to: base as Pt, near: rifle + 2, far: up - 2 })),
    ...(m.goal.type === 'survive' ? m.entries.map(e => { const d = dist(base, e) || 1; return { at: { x: base.x + ((e.x - base.x) / d) * 430, y: base.y + ((e.y - base.y) / d) * 430 }, to: base as Pt, near: 60, far: up } }) : []),
    ...m.crossings.slice(0, 2).map(c => ({ at: c as Pt, to: base as Pt, near: 90, far: up })),
  ]
  for (const j of useful) {
    if (hills.length >= want) break
    const home = Math.atan2(j.to.y - j.at.y, j.to.x - j.at.x)
    for (let k = 0; k < 300; k++) {
      // the side toward the start first, then anywhere round it, and smaller as room runs out
      const R = (75 + r() * 75) * (1 - k / 900), a = home + (r() - 0.5) * (k < 150 ? 2 : 6.283), d = (j.near + j.far) / 2 + (r() - 0.3) * R
      const c = { x: j.at.x + Math.cos(a) * d, y: j.at.y + Math.sin(a) * d }, pts = outline(c, R)
      if (!fits(c, pts)) continue
      const sees = [c, ...pts.map(p => ({ x: (p.x + c.x) / 2, y: (p.y + c.y) / 2 }))].some(p => { const q = dist(p, j.at); return q >= j.near && q <= j.far && p.x > 0 && p.y > 0 && p.x < W && p.y < H && !stops.some(b => boxDist(j.at, b) > 40 && segRect(p.x, p.y, j.at.x, j.at.y, b.x, b.y, b.x + b.w, b.y + b.h)) })
      if (sees) { hills.push(pts); break }
    }
  }
  // ---- the rest: scattered, big ones first
  for (let k = 0; k < 1500 && hills.length < want; k++) {
    const R = (120 + r() * 120) * (1 - k / 2700), c = { x: r() * W, y: r() * H }, pts = outline(c, R)
    if (fits(c, pts)) hills.push(pts)
  }
  return hills
}
