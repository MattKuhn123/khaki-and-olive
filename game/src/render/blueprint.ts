// The blueprint viewer: an Intel object (data/intel.ts) as a wireframe you can spin and zoom.
// Parts become 3D line segments (pure, tested); the viewer turns them with yaw and pitch and draws them in blue ink.
import type { Part } from '../data/intel'

export type V3 = [number, number, number]
export type Seg = [V3, V3]

const circle = (axis: 'x' | 'y' | 'z', c: V3, r: number, n = 16, off = 0): V3[] => {
  const pts: V3[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r
    pts.push(axis === 'y' ? [c[0] + u, c[1] + off, c[2] + v] : axis === 'x' ? [c[0] + off, c[1] + u, c[2] + v] : [c[0] + u, c[1] + v, c[2] + off])
  }
  return pts
}
const loop = (p: V3[]): Seg[] => p.map((a, i) => [a, p[(i + 1) % p.length]] as Seg)

/** Every part as line segments: boxes as 12 edges, cylinders and cones as two rims and some ribs, spheres as three
 *  rings, rings (like a washer or a handle) as two rims of a tube. */
export function partsToSegments(parts: Part[]): Seg[] {
  const out: Seg[] = []
  for (const p of parts) {
    if (p.k === 'box') {
      const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, y0 = p.y - p.h / 2, y1 = p.y + p.h / 2, z0 = p.z - p.d / 2, z1 = p.z + p.d / 2
      const c: V3[] = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]
      for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) out.push([c[a], c[b]])
    } else if (p.k === 'cyl') {
      const ax = p.axis ?? 'y', c: V3 = [p.x, p.y, p.z], n = 16, r2 = p.r2 ?? p.r
      const a = circle(ax, c, p.r, n, -p.h / 2), b = circle(ax, c, r2, n, p.h / 2)
      out.push(...loop(a), ...loop(b))
      for (let i = 0; i < n; i += 4) out.push([a[i], b[i]])
    } else if (p.k === 'sphere') {
      const c: V3 = [p.x, p.y, p.z]
      out.push(...loop(circle('x', c, p.r, 20)), ...loop(circle('y', c, p.r, 20)), ...loop(circle('z', c, p.r, 20)))
    } else {
      const ax = p.axis ?? 'y', c: V3 = [p.x, p.y, p.z], n = 20
      const a = circle(ax, c, p.r + p.t, n), b = circle(ax, c, Math.max(0.5, p.r - p.t), n)
      out.push(...loop(a), ...loop(b))
      for (let i = 0; i < n; i += 5) out.push([a[i], b[i]])
    }
  }
  return out
}

/** Furthest distance from the centre of the drawing, so the viewer can fit it to the frame. */
export function reach(segs: Seg[]): number {
  let r = 1
  for (const [a, b] of segs) for (const v of [a, b]) r = Math.max(r, Math.hypot(v[0], v[1], v[2]))
  return r
}

export interface View { yaw: number; pitch: number; zoom: number }
export const startView = (): View => ({ yaw: 0.7, pitch: 0.45, zoom: 1 })
export const clampView = (v: View): View => ({ yaw: v.yaw, pitch: Math.max(-1.45, Math.min(1.45, v.pitch)), zoom: Math.max(0.45, Math.min(4, v.zoom)) })

/** One point turned by the view and flattened to the screen (x, y) with a small perspective and its depth (-1 near .. 1 far). */
export function project(v: V3, view: View, fit: number): [number, number, number] {
  const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch)
  const x1 = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy
  const y2 = v[1] * cp - z1 * sp, z2 = v[1] * sp + z1 * cp
  const persp = 1 / (1 - z2 / (fit * 6))
  return [x1 * persp * view.zoom, -y2 * persp * view.zoom, Math.max(-1, Math.min(1, z2 / fit))]
}

/** The pen it is drawn with ("r,g,b") and whether it is on squared paper: blue ink on a grid, unless the screen's style says otherwise (--io-ink, --io-grid). */
export interface Pen { ink: string; grid: boolean }
const BLUE: Pen = { ink: '29,61,115', grid: true }
/** Draw the object centred in the canvas (css px size w x h): a faint grid, then the lines, far ones paler. */
export function drawBlueprint(ctx: CanvasRenderingContext2D, w: number, h: number, segs: Seg[], view: View, pen = BLUE) {
  ctx.clearRect(0, 0, w, h)
  if (pen.grid) {
    ctx.fillStyle = 'rgba(40,86,150,.10)'; ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(40,86,150,.22)'; ctx.lineWidth = 1; ctx.beginPath()
    for (let x = w % 24 / 2; x < w; x += 24) { ctx.moveTo(x, 0); ctx.lineTo(x, h) }
    for (let y = h % 24 / 2; y < h; y += 24) { ctx.moveTo(0, y); ctx.lineTo(w, y) }
    ctx.stroke()
  }
  const fit = reach(segs), k = Math.min(w, h) / 2 / (fit * 1.35)
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.lineCap = 'round'
  const lw = 1.6 / k
  for (const pass of [0, 1]) {
    ctx.beginPath()
    for (const [a, b] of segs) {
      const p = project(a, view, fit), q = project(b, view, fit), far = (p[2] + q[2]) / 2 > 0
      if (far === (pass === 0)) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]) }
    }
    ctx.strokeStyle = `rgba(${pen.ink},${pass === 0 ? 0.38 : 1})`; ctx.lineWidth = pass === 0 ? lw * 0.8 : lw * 1.15; ctx.stroke()
  }
  ctx.restore()
}

/** Hook a canvas up: one finger or mouse drag spins, pinch or wheel zooms, slow drift while untouched. Returns a stop function and a reset. */
export function mountBlueprint(canvas: HTMLCanvasElement, first: Seg[]) {
  let segs = first, view = startView(), drift = true, raf = 0, stopped = false
  const pts = new Map<number, { x: number; y: number }>()
  let pinch = 0
  const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); const w = Math.max(40, r.width), h = Math.max(40, r.height); if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d) } return { w, h, d } }
  const paint = () => { const { w, h, d } = size(), ctx = canvas.getContext('2d')!; ctx.setTransform(d, 0, 0, d, 0, 0); drawBlueprint(ctx, w, h, segs, view, pen) }
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  const css = getComputedStyle(canvas), pen: Pen = { ink: css.getPropertyValue('--io-ink').trim() || BLUE.ink, grid: css.getPropertyValue('--io-grid').trim() !== 'none' }
  canvas.style.touchAction = 'none'
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); drift = false; if (pts.size === 2) pinch = dist() })
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return
    if (pts.size === 1) view = clampView({ ...view, yaw: view.yaw + (e.clientX - p.x) * 0.012, pitch: view.pitch + (e.clientY - p.y) * 0.012 })
    p.x = e.clientX; p.y = e.clientY
    if (pts.size === 2) { const d = dist(); if (pinch > 0) view = clampView({ ...view, zoom: view.zoom * d / pinch }); pinch = d }
  })
  const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0 }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('wheel', e => { e.preventDefault(); view = clampView({ ...view, zoom: view.zoom * Math.exp(-e.deltaY * 0.0015) }) }, { passive: false })
  let last = performance.now()
  const frame = (t: number) => { if (stopped) return; const dt = Math.min(0.1, (t - last) / 1000); last = t; if (drift) view.yaw += dt * 0.35; paint(); raf = requestAnimationFrame(frame) }
  raf = requestAnimationFrame(frame)
  return { setSegs(next: Seg[]) { segs = next }, reset() { view = startView(); drift = true }, stop() { stopped = true; cancelAnimationFrame(raf) }, get view() { return view } }
}
