// The dossier screens' pieces: the briefing map with its grease-pencil marks.
// The map is the mission's own painted ground, shrunk, with the sector grid and the
// objectives on it; the marks (src/data/briefings.ts) are an SVG drawn over it.
import { THEME } from '../data/theme'
import { BRIEFINGS, type Briefing, type Mark } from '../data/briefings'
import type { MissionDef } from '../missions/types'
import type { Sim } from '../sim/sim'

export const PENCIL = THEME.pencil

/** The mission's briefing: its marks (none unless it has an entry) and its one briefing text as HTML
 *  (story, then the objective bullets), without the name heading: the folder prints the name itself. */
export function briefingFor(m: MissionDef): { html: string; marks: Mark[] } {
  return { html: m.briefing.intro.replace(/^\s*<h2>.*?<\/h2>/, ''), marks: BRIEFINGS[m.id]?.marks ?? [] }
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** A smooth pencil path through the points: a line, a curve through a middle point, or a cubic. */
function pathOf(p: { x: number; y: number }[]) {
  if (p.length < 3) return `M${p[0].x} ${p[0].y} L${p[p.length - 1].x} ${p[p.length - 1].y}`
  if (p.length === 3) { const c = { x: 2 * p[1].x - (p[0].x + p[2].x) / 2, y: 2 * p[1].y - (p[0].y + p[2].y) / 2 }; return `M${p[0].x} ${p[0].y} Q${c.x} ${c.y} ${p[2].x} ${p[2].y}` }
  return `M${p[0].x} ${p[0].y} C${p[1].x} ${p[1].y} ${p[2].x} ${p[2].y} ${p[3].x} ${p[3].y}`
}

/** The marks as SVG markup, in map pixels. */
let penIds = 0
export function marksSvg(marks: Mark[], W: number, H: number) {
  const pid = `pen${++penIds}` // each drawn map gets its own arrowhead ids (two maps can be on the page)
  const out: string[] = [`<defs>${(['khaki', 'olive'] as const).map(s => `<marker id="${pid}-${s}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${PENCIL[s]}"/></marker>`).join('')}</defs>`]
  for (const m of marks) {
    const c = PENCIL[m.side]
    if (m.k === 'arrow') out.push(`<path d="${pathOf(m.pts)}" fill="none" stroke="${c}" stroke-width="18" stroke-linecap="round" marker-end="url(#${pid}-${m.side})"/>`)
    else if (m.k === 'ring') out.push(`<ellipse cx="${m.x}" cy="${m.y}" rx="${m.rx}" ry="${m.ry}" fill="none" stroke="${c}" stroke-width="${m.dash === 'dot' ? 8 : 9}" stroke-linecap="round" ${m.dash === 'dash' ? 'stroke-dasharray="30 16"' : m.dash === 'dot' ? 'stroke-dasharray="6 18"' : ''}/>`)
    else if (m.k === 'box') out.push(`<rect x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}" fill="none" stroke="${c}" stroke-width="9"/>`)
    else out.push(`<text x="${m.x}" y="${m.y}" fill="${c}" font-family="'Permanent Marker',cursive" font-size="${m.size ?? 54}"${m.align === 'end' ? ' text-anchor="end"' : ''}${m.rot ? ` transform="rotate(${m.rot} ${m.x} ${m.y})"` : ''}>${esc(m.text)}</text>`)
  }
  return `<svg class="pencil" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${out.join('')}</svg>`
}

/** Paint the briefing map into `host`: ground, sector grid, objectives, then the pencil marks. */
export function drawBriefMap(host: HTMLElement, m: MissionDef, sim: Sim, ground: (HTMLCanvasElement | null)[], marks: Mark[]) {
  const W = m.size.w, H = m.size.h, scale = 0.4
  const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale)
  const g = cv.getContext('2d')!
  g.fillStyle = '#cfb887'; g.fillRect(0, 0, cv.width, cv.height)
  for (const layer of ground) if (layer) g.drawImage(layer, 0, 0, cv.width, cv.height)
  g.scale(scale, scale)
  // a faded print: the ground reads as a map, the pencil reads on top of it
  g.fillStyle = 'rgba(236,224,189,.28)'; g.fillRect(0, 0, W, H)
  const grid = sim.grid
  g.strokeStyle = 'rgba(35,31,18,.4)'; g.lineWidth = 3; g.setLineDash([14, 10])
  for (const x of grid.xs.slice(1, -1)) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke() }
  for (const y of grid.ys.slice(1, -1)) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
  g.setLineDash([]); g.fillStyle = 'rgba(35,31,18,.7)'; g.font = '40px "IBM Plex Mono", monospace'
  for (let i = 0; i < grid.cols; i++) g.fillText(String.fromCharCode(65 + i), grid.xs[i] + 12, 42)
  for (let j = 1; j < grid.rows; j++) g.fillText(String(j + 1), 10, grid.ys[j] + 42)
  // objectives: points to take are olive-filled rings, our base is a khaki square
  g.font = '34px "Special Elite", "Courier New", monospace'; g.lineWidth = 5
  for (const p of m.points) {
    g.fillStyle = p.base ? '#8f7a48' : '#4a5629'; g.strokeStyle = '#231f12'
    g.beginPath(); if (p.base) g.rect(p.x - 22, p.y - 22, 44, 44); else g.arc(p.x, p.y, 22, 0, Math.PI * 2)
    g.fill(); g.stroke()
    g.fillStyle = '#231f12'; g.fillText(p.name.toUpperCase(), p.x + 32, p.y + 12)
  }
  for (const t of m.targets?.(sim) ?? []) {
    g.strokeStyle = '#231f12'; g.lineWidth = 7
    g.beginPath(); g.moveTo(t.x - 20, t.y - 20); g.lineTo(t.x + 20, t.y + 20); g.moveTo(t.x + 20, t.y - 20); g.lineTo(t.x - 20, t.y + 20); g.stroke()
  }
  host.innerHTML = ''
  host.style.aspectRatio = `${W} / ${H}`; host.style.setProperty('--ar', String(W / H))
  host.appendChild(cv)
  host.insertAdjacentHTML('beforeend', marksSvg(marks, W, H))
}
