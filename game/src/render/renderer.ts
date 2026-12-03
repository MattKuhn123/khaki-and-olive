// Draws the battle. The sim says what happened (events); everything purely visual,
// like puddles, flying plastic men, smoke and sparks, lives here and uses Math.random freely.
import { ORDER_NOUN } from '../data/lines'
import { STATS } from '../data/stats'
import { centroid, type Sim } from '../sim/sim'
import { clamp } from '../sim/geom'
import type { Side, SimEvent, Squad, Unit } from '../sim/types'
import { paintTerrain, rr } from './terrain'

export const PAL = { khaki: '#cdb47b', khakiDeep: '#8a7444', khakiLight: '#e6d39e', olive: '#6f7f3d', oliveDeep: '#434f26', oliveLight: '#93a35a' }
const R = (a: number, b: number) => a + Math.random() * (b - a)
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

type Part = { k: string; x: number; y: number; vx?: number; vy?: number; life: number; max: number; r?: number; rot?: number; vr?: number; col?: string; sz?: number; delay?: number; gray?: number; a?: number }
type Decal = { k: string; x: number; y: number; t0?: number; col?: string; deep?: string; n?: number[]; face?: number; r?: number; rot?: number; sz?: number; scale?: number; side?: Side }
type Flyer = { x: number; y: number; z: number; vx: number; vy: number; vz: number; rot: number; vr: number; col: string; deep: string; light: string; done?: boolean; bounced?: boolean; n: number[] }

export interface SelState { squads: Squad[]; all: boolean }

export class Renderer {
  ctx: CanvasRenderingContext2D
  view = { sc: 1, sc0: 1, zoom: 1, camX: 0, camY: 0, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0, init: false }
  sim: Sim | null = null
  terrain: HTMLCanvasElement | null = null; scrubLayer: HTMLCanvasElement | null = null
  mess: HTMLCanvasElement; mctx: CanvasRenderingContext2D; MS = 1.5
  fog: HTMLCanvasElement; fctx: CanvasRenderingContext2D
  parts: Part[] = []; decals: Decal[] = []; flyers: Flyer[] = []
  tracers: { x1: number; y1: number; x2: number; y2: number; life: number; side: Side; heavy?: boolean; mg?: boolean }[] = []
  callouts: { x: number; y: number; text: string; col: string; t0: number }[] = []
  pings: { x: number; y: number; t0: number }[] = []
  orderFlash: { x: number; y: number; t0: number } | null = null
  shake = 0; flash = 0
  tagRects: { sq: Squad; x: number; y: number; w: number; h: number }[] = []
  mouse: { x: number; y: number } | null = null; armedPreview = false

  constructor(public cv: HTMLCanvasElement) {
    this.ctx = cv.getContext('2d')!
    this.mess = document.createElement('canvas'); this.mctx = this.mess.getContext('2d')!
    this.fog = document.createElement('canvas'); this.fctx = this.fog.getContext('2d')!
  }
  setSim(sim: Sim, keepView = false) {
    const first = !this.sim || this.sim.mission !== sim.mission
    this.sim = sim
    if (first) { const t = paintTerrain(sim.mission, sim.world); this.terrain = t.terrain; this.scrubLayer = t.scrubLayer }
    this.mess.width = sim.W * this.MS; this.mess.height = sim.H * this.MS; this.mctx.setTransform(this.MS, 0, 0, this.MS, 0, 0)
    this.fog.width = sim.W / 2; this.fog.height = sim.H / 2
    this.parts = []; this.decals = []; this.flyers = []; this.tracers = []; this.callouts = []; this.pings = []
    if (!keepView) this.view.init = false
    this.resize()
  }

  // ---------------- camera ----------------
  updateView() {
    const v = this.view, W = this.sim?.W ?? 1500, H = this.sim?.H ?? 950
    v.zoom = clamp(v.zoom, 1, 4); const sc = v.sc0 * v.zoom; v.sc = sc
    const hw = v.cw / (2 * sc), hh = v.ch / (2 * sc)
    v.camX = W <= 2 * hw ? W / 2 : clamp(v.camX, hw, W - hw)
    v.camY = H <= 2 * hh ? H / 2 : clamp(v.camY, hh, H - hh)
    v.ox = v.cw / 2 - v.camX * sc; v.oy = v.ch / 2 - v.camY * sc
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), v = this.view
    const W = this.sim?.W ?? 1500, H = this.sim?.H ?? 950
    this.cv.width = Math.max(1, Math.round(r.width * dpr)); this.cv.height = Math.max(1, Math.round(r.height * dpr))
    v.dpr = dpr; v.cw = r.width; v.ch = r.height; v.sc0 = Math.min(r.width / W, r.height / H) || 1
    if (!v.init && r.width > 0 && this.sim) {
      v.init = true; v.zoom = 1; v.camX = W / 2; v.camY = H / 2
      if (r.width < 600) { v.zoom = Math.max(r.width / W, r.height / H) / v.sc0; v.camX = this.sim.mission.phoneCamera.x; v.camY = this.sim.mission.phoneCamera.y }
    }
    this.updateView()
  }
  zoomAt(z: number, sx: number, sy: number) {
    const v = this.view, wx = (sx - v.ox) / v.sc, wy = (sy - v.oy) / v.sc
    v.zoom = clamp(z, 1, 4); const sc = v.sc0 * v.zoom
    v.camX = wx - (sx - v.cw / 2) / sc; v.camY = wy - (sy - v.ch / 2) / sc; this.updateView()
  }
  centerOn(x: number, y: number) { this.view.camX = x; this.view.camY = y; this.updateView() }
  w2s(x: number, y: number) { return { x: this.view.ox + x * this.view.sc, y: this.view.oy + y * this.view.sc } }
  onScreen(x: number, y: number) { const p = this.w2s(x, y); return p.x > -60 && p.y > -60 && p.x < this.view.cw + 60 && p.y < this.view.ch + 60 }

  // ---------------- events -> effects ----------------
  apply(ev: SimEvent, play: (kind: string, x?: number, y?: number, r?: number) => void) {
    const t = this.sim!.t
    switch (ev.e) {
      case 'shot': {
        this.tracers.push({ x1: ev.x1, y1: ev.y1, x2: ev.x2, y2: ev.y2, life: ev.heavy ? 0.12 : ev.weapon === 'mg' ? 0.12 : 0.09, side: ev.side, heavy: ev.heavy, mg: ev.weapon === 'mg' })
        this.parts.push({ k: 'flash', x: ev.x1, y: ev.y1, life: 0.06, max: 0.06 })
        if (!ev.hit) this.parts.push({ k: 'dust', x: ev.x2, y: ev.y2, life: 0.5, max: 0.5, r: 2 })
        play(ev.heavy ? 'cannon' : ev.weapon === 'mg' ? 'mg' : 'rifle', ev.x1, ev.y1)
        break
      }
      case 'spark':
        for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, v = R(40, 120); this.parts.push({ k: 'spark', x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(0.15, 0.3), max: 0.3 }) }
        play('spark', ev.x, ev.y); break
      case 'rocket': play('rocket', ev.x, ev.y); break
      case 'flame': {
        for (let i = 0; i < 7; i++) { const a = ev.a + R(-0.35, 0.35), v = R(170, 320); this.parts.push({ k: 'fire', x: ev.x + Math.cos(ev.a) * 8, y: ev.y + Math.sin(ev.a) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(0.25, 0.4), max: 0.4, r: R(3, 6) }) }
        play('flame', ev.x, ev.y); break
      }
      case 'explosion': this.explodeFx(ev.x, ev.y, ev.r, ev.small); play('boom', ev.x, ev.y, ev.r); break
      case 'hurt': { const col = ev.side === 'khaki' ? PAL.khaki : PAL.olive; for (let i = 0; i < 2; i++) this.parts.push({ k: 'chip', x: ev.x, y: ev.y, vx: R(-40, 40), vy: R(-40, 40), rot: R(0, 6), vr: R(-10, 10), life: 0.5, max: 0.5, col, sz: 1.4 }); break }
      case 'death': this.death(ev, t, play); break
      case 'callout': this.callouts.push({ x: ev.x, y: ev.y, text: ev.text, col: ev.col, t0: t }); if (this.callouts.length > 30) this.callouts.shift(); break
      case 'ping': this.pings.push({ x: ev.x, y: ev.y, t0: t }); break
      case 'decal':
        if (ev.k === 'scorch') this.decals.push({ k: 'scorch', x: ev.x, y: ev.y, r: ev.r })
        else if (ev.k === 'crate') this.decals.push({ k: 'crate', x: ev.x, y: ev.y, rot: R(-0.4, 0.4) })
        else this.decals.push({ k: 'wreck', x: ev.x, y: ev.y, face: ev.face, side: ev.side })
        break
      case 'orderFlash': this.orderFlash = { x: ev.x, y: ev.y, t0: t }; break
      case 'sfx': play(ev.kind, ev.x, ev.y); break
    }
  }
  private death(ev: Extract<SimEvent, { e: 'death' }>, t: number, play: (k: string, x?: number, y?: number) => void) {
    const khaki = ev.side === 'khaki', col = khaki ? PAL.khaki : PAL.olive, deep = khaki ? PAL.khakiDeep : PAL.oliveDeep
    if (ev.kind === 'tank') return
    const n: number[] = []; for (let i = 0; i < 9; i++) n.push(0.72 + Math.random() * 0.5)
    if (ev.how === 'burst') {
      let dx = ev.x - ev.bx, dy = ev.y - ev.by; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl
      const v = R(110, 220)
      this.flyers.push({ x: ev.x, y: ev.y, z: 2, vx: dx * v + R(-30, 30), vy: dy * v + R(-30, 30), vz: R(170, 280), rot: ev.face, vr: R(-16, 16), col, deep, light: khaki ? PAL.khakiLight : PAL.oliveLight, n })
    } else {
      this.decals.push({ k: 'melt', x: ev.x, y: ev.y, t0: t, col, deep, n, face: ev.face })
      for (let i = 0; i < 5; i++) this.parts.push({ k: 'smoke', x: ev.x + R(-3, 3), y: ev.y + R(-3, 3), vx: R(-4, 4), vy: R(-14, -6), life: R(1.2, 2.2), max: 2.2, r: R(2, 4), delay: i * 0.25, gray: ev.how === 'burn' ? 50 : 90 + Math.random() * 40 })
      play('sizzle', ev.x, ev.y)
    }
  }
  explodeFx(x: number, y: number, r: number, small?: boolean) {
    this.parts.push({ k: 'boom', x, y, life: 0.35, max: 0.35, r: r * 1.05 })
    this.parts.push({ k: 'ring', x, y, life: 0.5, max: 0.5, r })
    this.flash = Math.max(this.flash, Math.min(0.45, r / 120) * (small ? 0.4 : 1))
    for (let i = 0; i < (small ? 5 : 12); i++) { const a = Math.random() * 6.28, v = R(10, 50); this.parts.push({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, life: R(1.2, 2.4), max: 2.4, r: R(5, 10), delay: 0, gray: 120 + Math.random() * 50 }) }
    for (let i = 0; i < (small ? 8 : 22); i++) { const a = Math.random() * 6.28, v = R(60, 220); this.parts.push({ k: 'chip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: R(0, 6), vr: R(-20, 20), life: 0.5, max: 0.5, col: '#b89f72', sz: 1.6 }) }
    this.decals.push({ k: 'scorch', x, y, r: R(0.6, 0.78) * r })
    if (!small) this.decals.push({ k: 'crater', x, y, r: r * 0.42, rot: Math.random() * 6 })
    this.shake = Math.max(this.shake, reducedMotion ? 0 : r / (small ? 12 : 5))
  }
  step(dt: number) {
    const W = this.sim!.W, H = this.sim!.H
    for (const p of this.parts) {
      if (p.delay! > 0) { p.delay! -= dt; continue }
      p.life -= dt
      if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy! * dt; const f = p.k === 'smoke' ? 0.98 : p.k === 'fire' ? 0.93 : 0.9; p.vx *= f; p.vy! *= f }
      if (p.vr) { p.rot! += p.vr * dt; p.vr *= 0.9 }
      if (p.k === 'shard' && p.life <= 0) this.decals.push({ k: 'shard', x: p.x, y: p.y, rot: p.rot, col: p.col, sz: p.sz })
    }
    this.parts = this.parts.filter(p => p.life > 0)
    for (const t of this.tracers) t.life -= dt
    this.tracers = this.tracers.filter(t => t.life > 0)
    this.shake *= 0.86; this.flash *= 0.82
    for (const f of this.flyers) {
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vz -= 560 * dt; f.rot += f.vr * dt
      f.x = clamp(f.x, 4, W - 4); f.y = clamp(f.y, 4, H - 4)
      if (f.z <= 0) {
        if (!f.bounced && f.vz < -120) { f.z = 0; f.vz = -f.vz * 0.3; f.vx *= 0.45; f.vy *= 0.45; f.vr *= 0.5; f.bounced = true; this.parts.push({ k: 'dust', x: f.x, y: f.y, life: 0.5, max: 0.5, r: 3 }) }
        else {
          f.done = true
          if (Math.random() < 0.5) { this.decals.push({ k: 'melt', x: f.x, y: f.y, t0: this.sim!.t, col: f.col, deep: f.deep, n: f.n, face: f.rot }) }
          else { this.decals.push({ k: 'base', x: f.x, y: f.y, deep: f.deep, rot: Math.random() * 6 }); for (let i = 0; i < 11; i++) { const a = Math.random() * Math.PI * 2, v = R(50, 150); this.parts.push({ k: 'shard', x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: R(0, 6), vr: R(-14, 14), life: R(0.4, 0.8), max: 0.8, col: Math.random() < 0.3 ? f.deep : f.col, sz: R(1.6, 3.2) }) } }
        }
      }
    }
    this.flyers = this.flyers.filter(f => !f.done)
  }

  // ---------------- drawing ----------------
  private us() { return clamp(0.55 / this.view.sc, 1, 1.7) }
  private drawUnit(s: Unit, ghost = false) {
    const ctx = this.ctx, k = s.side === 'khaki'
    const col = k ? PAL.khaki : PAL.olive, deep = k ? PAL.khakiDeep : PAL.oliveDeep, light = k ? PAL.khakiLight : PAL.oliveLight
    if (s.armored) return this.drawTank(s)
    const us = this.us()
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(us, us)
    if (ghost || (k && s.squad.order.type === 'recon')) ctx.globalAlpha = 0.62
    const ink = k ? '#2a2210' : '#1c2210'
    ctx.fillStyle = 'rgba(40,30,12,.32)'; ctx.beginPath(); ctx.ellipse(3.2, 4.2, 6.6, 4.6, 0.6, 0, 7); ctx.fill()
    ctx.fillStyle = deep; ctx.beginPath(); ctx.arc(0, 0, 6.6, 0, 7); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.stroke()
    ctx.rotate(s.face); ctx.lineCap = 'round'
    if (s.kind === 'mg') {
      // prone gunner: body stretched out behind, a thick gun on a bipod in front
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(-3, 0, 6.5, 3.6, 0, 0, 7); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke()
      ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(14, 0); ctx.stroke()
      ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(13, -3.5); ctx.moveTo(11, 0); ctx.lineTo(13, 3.5); ctx.stroke()
      ctx.fillStyle = light; ctx.beginPath(); ctx.arc(2, 0, 3, 0, 7); ctx.fill(); ctx.strokeStyle = deep; ctx.lineWidth = 1; ctx.stroke()
    } else {
      if (s.kind === 'bazooka') { ctx.fillStyle = ink; rr(ctx, -6, 1.6, 19, 3.6, 1.6); ctx.fill(); ctx.fillStyle = '#5c5a48'; ctx.fillRect(10, 1.4, 3.5, 4) }
      else if (s.kind === 'flame') { ctx.fillStyle = '#5c5a48'; ctx.beginPath(); ctx.arc(-5.5, -2, 2.4, 0, 7); ctx.arc(-5.5, 2, 2.4, 0, 7); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1, 2.3); ctx.lineTo(10, 2.3); ctx.stroke(); if (this.sim!.t - s.flaming < 0.3) { ctx.fillStyle = 'rgba(255,170,60,.9)'; ctx.beginPath(); ctx.arc(11, 2.3, 2, 0, 7); ctx.fill() } }
      else { ctx.strokeStyle = ink; ctx.lineWidth = 1.9; ctx.beginPath(); ctx.moveTo(1, 2.3); ctx.lineTo(10.5, 2.3); ctx.stroke() }
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 5.6, 0, 0, 7); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke()
      ctx.fillStyle = light; ctx.beginPath(); ctx.arc(0.6, 0, 3.2, 0, 7); ctx.fill(); ctx.strokeStyle = deep; ctx.lineWidth = 1; ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-0.3, -1.2, 1.1, 0, 7); ctx.fill()
    }
    ctx.restore()
    if (s.supp > 0.6) { ctx.strokeStyle = 'rgba(226,122,59,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y, 9 * us, -2.4, -0.7); ctx.stroke() }
    if (s.hp < s.maxHp * 0.6) { ctx.fillStyle = 'rgba(70,40,20,.55)'; ctx.beginPath(); ctx.arc(s.x - 1.5, s.y + 2, 1.6, 0, 7); ctx.fill() }
  }
  private drawTank(s: Unit) {
    const ctx = this.ctx, k = s.side === 'khaki', col = k ? PAL.khaki : PAL.olive, deep = k ? PAL.khakiDeep : PAL.oliveDeep, light = k ? PAL.khakiLight : PAL.oliveLight
    const us = clamp(0.55 / this.view.sc, 1, 1.5)
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(us, us); ctx.rotate(s.face)
    ctx.fillStyle = 'rgba(60,44,18,.3)'; ctx.fillRect(-14, -10, 32, 24)
    ctx.fillStyle = deep; rr(ctx, -17, -13, 33, 7, 2); ctx.fill(); rr(ctx, -17, 6, 33, 7, 2); ctx.fill()
    ctx.strokeStyle = 'rgba(40,30,10,.35)'; ctx.lineWidth = 1; for (let x = -15; x < 16; x += 4) { ctx.beginPath(); ctx.moveTo(x, -13); ctx.lineTo(x, -6); ctx.moveTo(x, 6); ctx.lineTo(x, 13); ctx.stroke() }
    ctx.fillStyle = col; rr(ctx, -15, -8, 29, 16, 3); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(-13, -7, 25, 3)
    ctx.strokeStyle = deep; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(20, 0); ctx.stroke()
    ctx.fillStyle = light; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fill(); ctx.strokeStyle = deep; ctx.lineWidth = 1; ctx.stroke()
    ctx.restore()
    if (s.hp < s.maxHp) { const w = 28 * us, f = Math.max(0, s.hp / s.maxHp); ctx.fillStyle = 'rgba(20,22,16,.7)'; ctx.fillRect(s.x - w / 2, s.y - 20 * us, w, 3.5 * us); ctx.fillStyle = f > 0.4 ? (k ? '#cdb47b' : '#93a35a') : '#e27a3b'; ctx.fillRect(s.x - w / 2, s.y - 20 * us, w * f, 3.5 * us) }
  }
  private blob(x: number, y: number, r: number, n: number[]) {
    const ctx = this.ctx; ctx.beginPath(); const L = n.length
    for (let i = 0; i <= L; i++) { const a0 = (i / L) * 6.283, rr0 = r * n[i % L], a1 = ((i + 0.5) / L) * 6.283, rr1 = (r * (n[i % L] + n[(i + 1) % L])) / 2; const px = x + Math.cos(a0) * rr0, py = y + Math.sin(a0) * rr0; if (!i) ctx.moveTo(px, py); else ctx.quadraticCurveTo(px, py, x + Math.cos(a1) * rr1, y + Math.sin(a1) * rr1) }
    ctx.closePath()
  }
  private drawDecal(d: Decal) {
    const ctx = this.ctx
    if (d.k === 'crate') { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot!); ctx.fillStyle = 'rgba(40,30,10,.3)'; ctx.fillRect(-6, -4, 14, 12); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(-7, -6, 14, 12); ctx.strokeStyle = '#5a4322'; ctx.lineWidth = 1; ctx.strokeRect(-7, -6, 14, 12); ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(7, 6); ctx.moveTo(7, -6); ctx.lineTo(-7, 6); ctx.stroke(); ctx.restore(); return }
    if (d.k === 'crater') { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot!); ctx.fillStyle = 'rgba(70,52,30,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, d.r! * 1.15, d.r!, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(220,200,160,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(-1, -1, d.r! * 1.15, d.r!, 0, 3.6, 6.0); ctx.stroke(); ctx.restore(); return }
    if (d.k === 'wreck') { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.face! + 0.2); ctx.fillStyle = '#2b241b'; rr(ctx, -17, -13, 33, 7, 2); ctx.fill(); rr(ctx, -17, 6, 33, 7, 2); ctx.fill(); ctx.fillStyle = d.side === 'olive' ? '#3c4224' : '#4a3c2a'; rr(ctx, -15, -8, 29, 16, 3); ctx.fill(); ctx.fillStyle = '#5c4b34'; ctx.beginPath(); ctx.arc(-1, 1, 6.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#2b241b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1, 1); ctx.lineTo(14, 8); ctx.stroke(); ctx.restore(); return }
    if (d.k === 'scorch') { const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r!); g.addColorStop(0, 'rgba(50,36,22,.55)'); g.addColorStop(0.6, 'rgba(70,52,30,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y, d.r!, 0, 7); ctx.fill() }
    else if (d.k === 'melt') {
      const p = Math.min(1, (this.sim!.t - d.t0!) / 2.2), r = (4 + 7 * p) * (d.scale || 1)
      ctx.save(); ctx.globalAlpha = 1 - 0.45 * p; ctx.translate(d.x, d.y); ctx.scale(1.3, 0.72); ctx.translate(-d.x, -d.y)
      ctx.fillStyle = d.deep!; this.blob(d.x, d.y, r, d.n!); ctx.fill()
      ctx.globalAlpha *= 0.7; ctx.fillStyle = d.col!; this.blob(d.x - 0.6, d.y - 0.6, r * 0.7, d.n!); ctx.fill()
      ctx.restore()
      if (p < 1) { ctx.fillStyle = d.col!; ctx.globalAlpha = 1 - p * 0.5; ctx.beginPath(); ctx.arc(d.x, d.y - 2 * (1 - p), 4.6 * (1 - p) + 0.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
    } else if (d.k === 'base') { ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = d.deep!; ctx.lineWidth = 1.6; ctx.setLineDash([2.5, 2]); ctx.beginPath(); ctx.ellipse(d.x, d.y, 6, 4, d.rot!, d.rot!, d.rot! + 4.2); ctx.stroke(); ctx.restore() }
    else if (d.k === 'shard') { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot!); ctx.fillStyle = d.col!; ctx.beginPath(); ctx.moveTo(-d.sz!, -d.sz! * 0.5); ctx.lineTo(d.sz!, 0); ctx.lineTo(-d.sz! * 0.4, d.sz! * 0.7); ctx.closePath(); ctx.fill(); ctx.restore() }
  }

  render(sel: SelState, armed: string | null) {
    const { sc, ox, oy, dpr } = this.view, sim = this.sim
    let ctx = this.ctx
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#141510'; ctx.fillRect(0, 0, this.view.cw, this.view.ch)
    if (!sim || !this.terrain) return
    const W = sim.W, H = sim.H
    const sx = this.shake > 0.3 ? R(-this.shake, this.shake) : 0, sy = this.shake > 0.3 ? R(-this.shake, this.shake) : 0
    ctx.setTransform(sc * dpr, 0, 0, sc * dpr, (ox + sx * sc) * dpr, (oy + sy * sc) * dpr)
    ctx.drawImage(this.terrain, 0, 0, W, H)
    // finished decals are baked into the mess layer so they cost nothing per frame
    { const live: Decal[] = []; const main = this.ctx; this.ctx = this.mctx
      for (const d of this.decals) { if (d.k === 'melt' && sim.t - d.t0! < 2.3) live.push(d); else this.drawDecal(d) }
      this.ctx = main; this.decals = live }
    ctx = this.ctx
    ctx.drawImage(this.mess, 0, 0, W, H)
    for (const d of this.decals) this.drawDecal(d)
    for (const pt of sim.points) this.drawPoint(pt)
    // napalm fires
    for (const f of sim.fires) {
      const life = clamp((f.until - sim.t) / 2, 0, 1)
      for (let i = 0; i < 7; i++) { const a = f.seed + i * 0.9 + sim.t * 0.7, d = (i ? 0.55 : 0) * f.r * (0.7 + 0.3 * Math.sin(sim.t * 5 + i)), x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d * 0.8, r = f.r * (0.45 + 0.15 * Math.sin(sim.t * 9 + i * 2)) * (0.6 + 0.4 * life)
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,236,150,${0.9 * life})`); g.addColorStop(0.45, `rgba(240,130,40,${0.75 * life})`); g.addColorStop(1, 'rgba(200,60,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
    }
    for (const sh of sim.shells) { const left = sh.land - sim.t; if (left < 1.6) { const f = 1 - left / 1.6; ctx.strokeStyle = `rgba(226,122,59,${0.3 + 0.6 * f})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sh.x, sh.y, 48 * (1 - f * 0.6), 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(sh.x, sh.y, 3, 0, 7); ctx.stroke() } }
    const selSet = new Set(sel.squads)
    for (const sq of sim.squads) if (sq.side === 'khaki') this.drawOrder(sq, selSet.has(sq))
    const showAll = !!sim.over
    ctx.font = '600 10px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (const v of sim.seenK.values()) { if (!v.e.alive || sim.visK.has(v.e) || showAll) continue; const age = sim.t - v.t; if (age > 20) continue; const a = 0.55 * (1 - age / 20); ctx.strokeStyle = `rgba(67,79,38,${a})`; ctx.lineWidth = 1.4; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.arc(v.x, v.y, v.e.armored ? 14 : 6.5, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = `rgba(67,79,38,${a})`; ctx.fillText('?', v.x, v.y + 0.5) }
    ctx.strokeStyle = 'rgba(159,183,201,.7)'; ctx.lineWidth = 1.2 / Math.min(1, sc); ctx.setLineDash([2 / sc, 4 / sc])
    for (const s of sim.units) if (s.alive && s.holding && s.target?.alive) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.target.x, s.target.y); ctx.stroke() }
    ctx.setLineDash([])
    for (const s of sim.units) { if (!s.alive) continue; if (s.side === 'olive' && !showAll && !sim.visK.has(s)) continue; this.drawUnit(s) }
    // sergeant marker
    const us = this.us()
    for (const sq of sim.squads) { const L = sq.leader; if (!L || !L.alive) continue; const d = 3.2 * us, y = L.y - 9 * us; ctx.fillStyle = '#f4e8c4'; ctx.strokeStyle = '#3a3324'; ctx.lineWidth = us; ctx.beginPath(); ctx.moveTo(L.x, y - d); ctx.lineTo(L.x + d, y); ctx.lineTo(L.x, y + d); ctx.lineTo(L.x - d, y); ctx.closePath(); ctx.fill(); ctx.stroke() }
    for (const pg of this.pings) { const f = (sim.t - pg.t0) / 1.2; if (f > 1) continue; ctx.strokeStyle = `rgba(226,122,59,${1 - f})`; ctx.lineWidth = 2 / sc; ctx.beginPath(); ctx.arc(pg.x, pg.y, (8 + f * 22) / Math.min(1, sc * 1.6), 0, 7); ctx.stroke() }
    this.pings = this.pings.filter(pg => sim.t - pg.t0 < 1.2)
    ctx.strokeStyle = 'rgba(244,232,196,.9)'; ctx.lineWidth = 1.2 * us
    for (const q of sel.squads) for (const m of q.members) if (m.alive) { ctx.beginPath(); ctx.arc(m.x, m.y, (m.armored ? 20 : 9.5) * us, 0, 7); ctx.stroke() }
    // olive troop trucks
    for (const tr of sim.transports) { ctx.save(); ctx.translate(tr.x, tr.y); ctx.fillStyle = 'rgba(40,30,10,.3)'; ctx.fillRect(-11, -24, 26, 52); ctx.fillStyle = PAL.oliveDeep; ctx.fillRect(-13, -28, 26, 50); ctx.fillStyle = PAL.olive; ctx.fillRect(-11, -26, 22, 30); ctx.fillStyle = PAL.oliveLight; ctx.fillRect(-10, 8, 20, 12); ctx.fillStyle = '#2b2f22'; ctx.fillRect(-8, 12, 16, 4); ctx.restore() }
    ctx.drawImage(this.scrubLayer!, 0, 0, W, H)
    // rockets: a dart with a smoky trail
    for (const r of sim.rockets) {
      const a = Math.atan2(r.ty - r.sy, r.tx - r.sx)
      if (Math.random() < 0.8) this.parts.push({ k: 'smoke', x: r.x - Math.cos(a) * 6, y: r.y - Math.sin(a) * 6, vx: R(-6, 6), vy: R(-6, 6), life: R(0.5, 0.9), max: 0.9, r: R(1.5, 3), delay: 0, gray: 200 })
      ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(a); ctx.fillStyle = '#4a4a3c'; rr(ctx, -6, -1.6, 10, 3.2, 1.5); ctx.fill(); ctx.fillStyle = 'rgba(255,200,90,.95)'; ctx.beginPath(); ctx.arc(-7, 0, 2, 0, 7); ctx.fill(); ctx.restore()
    }
    for (const pl of sim.planes) for (const sh of [true, false]) {
      ctx.save(); ctx.translate(pl.x + (sh ? 34 : 0), pl.y + (sh ? 46 : 0)); const k = 1.6
      ctx.fillStyle = sh ? 'rgba(40,30,10,.25)' : PAL.khaki; ctx.strokeStyle = PAL.khakiDeep; ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.ellipse(0, 0, 5 * k, 20 * k, 0, 0, 7); ctx.fill(); if (!sh) ctx.stroke()
      rr(ctx, -26 * k, -6 * k, 52 * k, 9 * k, 3); ctx.fill(); if (!sh) ctx.stroke()
      rr(ctx, -10 * k, 14 * k, 20 * k, 5 * k, 2); ctx.fill()
      ctx.restore()
    }
    ctx.lineCap = 'round'
    for (const t of this.tracers) {
      const a = t.life * 9
      ctx.strokeStyle = t.mg ? `rgba(255,${t.side === 'khaki' ? 220 : 170},90,${Math.min(1, a * 1.2)})` : t.side === 'khaki' ? `rgba(255,236,170,${a})` : `rgba(255,200,140,${a})`
      ctx.lineWidth = t.heavy ? 3 : t.mg ? 1.9 : 1.3; ctx.beginPath(); ctx.moveTo(t.x1, t.y1); ctx.lineTo(t.x2, t.y2); ctx.stroke()
    }
    for (const p of this.parts) {
      if (p.delay! > 0) continue; const f = p.life / p.max
      if (p.k === 'flash') { ctx.fillStyle = 'rgba(255,230,150,.95)'; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill() }
      else if (p.k === 'dust') { ctx.fillStyle = `rgba(200,176,128,${0.7 * f})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r! + (1 - f) * 5, 0, 7); ctx.fill() }
      else if (p.k === 'smoke') { const g = p.gray! | 0; ctx.fillStyle = `rgba(${g},${g - 6},${g - 14},${0.45 * f})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r! * (1 + (1 - f) * 1.6), 0, 7); ctx.fill() }
      else if (p.k === 'ring') { ctx.strokeStyle = `rgba(214,190,140,${0.7 * f})`; ctx.lineWidth = 6 * f + 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r! * (0.6 + (1 - f) * 1.4), 0, 7); ctx.stroke() }
      else if (p.k === 'boom') { const br = p.r || 46; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, br * (1.2 - f * 0.4)); g.addColorStop(0, `rgba(255,240,190,${f})`); g.addColorStop(0.4, `rgba(240,150,60,${0.8 * f})`); g.addColorStop(1, 'rgba(240,120,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, br * 1.1, 0, 7); ctx.fill() }
      else if (p.k === 'fire') { ctx.fillStyle = `rgba(255,${120 + 100 * f | 0},40,${0.85 * f})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r! * (1.6 - f), 0, 7); ctx.fill() }
      else if (p.k === 'spark') { ctx.strokeStyle = `rgba(255,240,170,${f})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx! * 0.03, p.y - p.vy! * 0.03); ctx.stroke() }
      else if (p.k === 'shard' || p.k === 'chip') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot!); ctx.fillStyle = p.col!; ctx.beginPath(); ctx.moveTo(-p.sz!, -p.sz! * 0.5); ctx.lineTo(p.sz!, 0); ctx.lineTo(-p.sz! * 0.4, p.sz! * 0.7); ctx.closePath(); ctx.fill(); ctx.restore() }
    }
    for (const m of sim.smokes) {
      const age = sim.t - m.t0; if (age < 0) continue; const a = clamp(age / 1.2, 0, 1) * clamp((m.until - sim.t) / 3, 0, 1)
      for (let i = 0; i < 11; i++) { const ang = m.seed + i * 0.57 + age * 0.05 * (i % 3 - 1), d = i ? 20 + ((m.seed * 7 + i * 13) % 38) : 0, x = m.x + Math.cos(ang) * d * (0.6 + 0.4 * Math.min(1, age)), y = m.y + Math.sin(ang) * d * 0.8, r = (26 + ((i * 17) % 14)) * (0.7 + 0.3 * Math.min(1, age / 2))
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(222,218,205,${0.78 * a})`); g.addColorStop(0.7, `rgba(200,196,182,${0.5 * a})`); g.addColorStop(1, 'rgba(190,186,170,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
    }
    if (!showAll) {
      const f = this.fctx
      f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, this.fog.width, this.fog.height)
      f.fillStyle = 'rgba(22,24,16,.36)'; f.fillRect(0, 0, this.fog.width, this.fog.height)
      f.setTransform(0.5, 0, 0, 0.5, 0, 0); f.globalCompositeOperation = 'destination-out'
      for (const u of sim.uavs) { const g = f.createRadialGradient(u.x, u.y, u.r * 0.7, u.x, u.y, u.r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g; f.beginPath(); f.arc(u.x, u.y, u.r, 0, 7); f.fill() }
      for (const s of sim.units) { if (!s.alive || s.side !== 'khaki') continue; const r = sim.sightOf(s), g = f.createRadialGradient(s.x, s.y, r * 0.6, s.x, s.y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g; f.beginPath(); f.arc(s.x, s.y, r, 0, 7); f.fill() }
      ctx.drawImage(this.fog, 0, 0, W, H)
    }
    for (const f of this.flyers) {
      const k = 1 + f.z / 220
      ctx.fillStyle = `rgba(60,44,18,${0.3 / k})`; ctx.beginPath(); ctx.ellipse(f.x, f.y, 6 / k + 2, 5 / k + 1.5, 0, 0, 7); ctx.fill()
      ctx.save(); ctx.translate(f.x, f.y - f.z * 0.55); ctx.scale(k, k); ctx.rotate(f.rot)
      ctx.fillStyle = f.deep; ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, 7); ctx.fill()
      ctx.strokeStyle = f.deep; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(1, 2); ctx.lineTo(10, 2); ctx.stroke()
      ctx.fillStyle = f.col; ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 5.3, 0, 0, 7); ctx.fill()
      ctx.fillStyle = f.light; ctx.beginPath(); ctx.arc(0.8, 0, 3.1, 0, 7); ctx.fill()
      ctx.restore()
    }
    for (const u of sim.uavs) {
      const left = u.until - sim.t; ctx.strokeStyle = `rgba(159,183,201,${left < 3 ? 0.25 + 0.25 * Math.sin(sim.t * 12) : 0.45})`; ctx.lineWidth = 1.5 / Math.min(1, sc); ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(u.x, u.y, u.r, 0, 7); ctx.stroke(); ctx.setLineDash([])
      const a = (sim.t - u.t0) * 0.8, dx = u.x + Math.cos(a) * 70, dy = u.y + Math.sin(a) * 70
      for (const sh of [true, false]) { ctx.save(); ctx.translate(dx + (sh ? 16 : 0), dy + (sh ? 22 : 0)); ctx.rotate(a + Math.PI); ctx.fillStyle = sh ? 'rgba(40,30,10,.22)' : '#9fb7c9'; ctx.strokeStyle = '#4b5d6b'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, 3, 10, 0, 0, 7); ctx.fill(); if (!sh) ctx.stroke(); rr(ctx, -14, -2, 28, 4, 2); ctx.fill(); if (!sh) ctx.stroke(); ctx.restore() }
    }
    const chute = (x: number, y: number, f: number, col: string) => { const z = (1 - f) * 90, k = 1 + (1 - f) * 0.8; ctx.fillStyle = `rgba(60,44,18,${0.15 + 0.2 * f})`; ctx.beginPath(); ctx.ellipse(x, y, 6, 4, 0, 0, 7); ctx.fill()
      ctx.save(); ctx.translate(x + Math.sin(sim.t * 3 + x) * 3 * (1 - f), y - z); ctx.scale(k, k); ctx.strokeStyle = 'rgba(80,70,50,.8)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(0, 0); ctx.lineTo(9, -12); ctx.stroke()
      ctx.fillStyle = '#ece4cc'; ctx.strokeStyle = '#8f8670'; ctx.beginPath(); ctx.arc(0, -12, 10, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill(); ctx.restore() }
    for (const c of sim.crates) chute(c.x, c.y, clamp((sim.t - c.t0) / (c.land - c.t0), 0, 1), '#8a6a3a')
    for (const g of sim.paraFall) for (const p of g.pts) chute(p.x, p.y, clamp((sim.t - g.t0) / (g.land - g.t0), 0, 1), PAL.khaki)
    this.drawOverlay(sel, armed)
    if (this.flash > 0.02) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = `rgba(255,246,220,${this.flash})`; ctx.fillRect(0, 0, this.view.cw, this.view.ch) }
  }
  private drawPoint(pt: Sim['points'][number]) {
    const ctx = this.ctx, own = pt.owner, col = own === 'khaki' ? PAL.khaki : own === 'olive' ? PAL.olive : '#bdb39a'
    ctx.save()
    ctx.fillStyle = own === 'khaki' ? 'rgba(205,180,123,.13)' : own === 'olive' ? 'rgba(80,96,40,.13)' : 'rgba(230,220,190,.1)'
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill()
    ctx.setLineDash([6, 6]); ctx.strokeStyle = col; ctx.globalAlpha = pt.base ? 0.45 : 0.8; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1
    if (pt.k && pt.o) { ctx.strokeStyle = `rgba(226,122,59,${0.5 + 0.4 * Math.sin(this.sim!.t * 6)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r + 4, 0, 7); ctx.stroke() }
    ctx.restore()
  }
  private drawOrder(sq: Squad, sel: boolean) {
    const ctx = this.ctx, al = sq.members.filter(m => m.alive); if (!al.length) return
    const o = sq.order, c = centroid(al), col = sel ? 'rgba(244,232,196,.95)' : 'rgba(244,232,196,.45)'
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = sel ? 1.8 : 1.2
    if (!o.initial && Math.hypot(o.x - c.x, o.y - c.y) > 30 && !sq.arrived) { ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(o.x, o.y); ctx.stroke(); ctx.setLineDash([]) }
    if (sel) {
      ctx.strokeStyle = 'rgba(244,232,196,.25)'; ctx.lineWidth = 1
      for (const m of al) if (m.path) { ctx.beginPath(); ctx.moveTo(m.x, m.y); for (let i = m.pi; i < m.path.length; i++) ctx.lineTo(m.path[i].x, m.path[i].y); ctx.stroke() }
      const sight = this.sim!.sightOf(al[0]), range = Math.max(...al.map(m => STATS.weapons[m.weapon].range)), sc = this.view.sc
      ctx.strokeStyle = 'rgba(159,183,201,.55)'; ctx.lineWidth = 1.5 / sc; ctx.setLineDash([6 / sc, 5 / sc]); ctx.beginPath(); ctx.arc(c.x, c.y, sight, 0, 7); ctx.stroke(); ctx.setLineDash([])
      ctx.strokeStyle = 'rgba(244,232,196,.35)'; ctx.beginPath(); ctx.arc(c.x, c.y, range, 0, 7); ctx.stroke()
    }
  }
  private squadStatus(sq: Squad): [string, string] {
    const sim = this.sim!, al = sq.members.filter(m => m.alive)
    if (al.filter(m => m.supp > STATS.pinnedAt && !m.armored).length >= Math.ceil(al.length / 2) && sq.order.type !== 'fallback') return ['PINNED', '#e27a3b']
    if (sq.leader && !sq.leader.alive) return [`NO SERGEANT · ${Math.max(0, Math.ceil((sq.leader.respawnAt ?? 0) - sim.t))}s`, '#e27a3b']
    if (al.some(m => sim.t - m.lastFired < 1.2)) return ['FIRING', '#f3e3a6']
    if (al.some(m => m.holding)) return ['HOLDING FIRE', '#9fb7c9']
    if (al.some(m => m.path)) return [sq.order.type === 'fallback' ? 'FALLING BACK' : 'MOVING', '#ebe4cf']
    return [sq.order.initial ? 'WAITING' : 'IN POSITION', '#a29c86']
  }
  private drawOverlay(sel: SelState, armed: string | null) {
    const sim = this.sim!, ctx = this.ctx, v = this.view, narrow = v.cw < 600, fs = narrow ? 11 : 12
    const selSet = new Set(sel.squads)
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); ctx.lineCap = 'round'
    for (const sq of sim.squads) {
      if (sq.side !== 'khaki' || !sq.members.some(m => m.alive)) continue; const o = sq.order; if (o.initial) continue
      const s = selSet.has(sq), p = this.w2s(o.x, o.y), col = s ? 'rgba(244,232,196,.95)' : 'rgba(244,232,196,.5)'
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2; ICON[o.type](ctx, p.x, p.y)
      ctx.font = `600 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'
      const label = `${sq.key} · ${ORDER_NOUN[o.type].toUpperCase()}`
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,22,16,.7)'; ctx.strokeText(label, p.x, p.y + 12); ctx.fillText(label, p.x, p.y + 12)
    }
    if (this.orderFlash && sim.t - this.orderFlash.t0 < 0.6) { const f = (sim.t - this.orderFlash.t0) / 0.6, p = this.w2s(this.orderFlash.x, this.orderFlash.y); ctx.strokeStyle = `rgba(244,232,196,${1 - f})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 8 + f * 26, 0, 7); ctx.stroke() }
    for (const pt of sim.points) {
      const own = pt.owner, col = own === 'khaki' ? PAL.khaki : own === 'olive' ? '#8fa052' : '#c9bfa4'
      const q = this.w2s(pt.x, pt.y - pt.r), x = q.x, y = q.y - 14
      ctx.font = `400 ${narrow ? 12 : 15}px "Saira Stencil One", Impact, sans-serif`
      const lbl = pt.name.toUpperCase() + (pt.owner === 'khaki' && !pt.base ? ' · CP' : pt.base ? ' · CP' : ''), tw = ctx.measureText(lbl).width
      ctx.fillStyle = 'rgba(27,29,22,.85)'; rr(ctx, x - tw / 2 - 26, y - 12, tw + 36, 24, 3); ctx.fill()
      ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, x - tw / 2 + 2, y + 1)
      const cx = x - tw / 2 - 13, f = (pt.prog + 100) / 200
      ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, y, 6, 0, 7); ctx.stroke()
      ctx.strokeStyle = PAL.khaki; ctx.beginPath(); ctx.arc(cx, y, 6, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke()
    }
    this.tagRects = []
    for (const sq of sim.squads) {
      if (sq.side !== 'khaki') continue; const al = sq.members.filter(m => m.alive); if (!al.length) continue
      const s = selSet.has(sq), c = centroid(al); let top = al[0]; for (const m of al) if (m.y < top.y) top = m
      const p = this.w2s(c.x, top.y); let y = p.y - (top.armored ? 30 : 22)
      const [status, scol] = this.squadStatus(sq), st = sq.order.initial ? 'READY' : ORDER_NOUN[sq.order.type].toUpperCase()
      const seen = al.some(m => sim.visO.has(m))
      ctx.font = `600 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`
      const w1 = ctx.measureText(st).width, w2 = ctx.measureText(status).width, w = 18 + 6 + w1 + 8 + w2 + 22
      const x = clamp(p.x - w / 2, 4, v.cw - w - 4), h = 18
      let y0 = y; for (let k = 0; k < 6; k++) { const hit = this.tagRects.find(t => x < t.x + t.w + 3 && x + w > t.x - 3 && y0 - h / 2 < t.y + t.h + 2 && y0 + h / 2 > t.y - 2); if (!hit) break; y0 = hit.y - h / 2 - 3 }
      y = y0
      ctx.fillStyle = 'rgba(24,26,19,.9)'; rr(ctx, x, y - h / 2, w, h, 3); ctx.fill()
      if (s) { ctx.strokeStyle = PAL.khaki; ctx.lineWidth = 1.5; ctx.stroke() }
      ctx.fillStyle = s ? PAL.khaki : sq.role === 'special' ? '#4a4a2c' : '#3a3e30'; rr(ctx, x + 2, y - h / 2 + 2, 16, h - 4, 2); ctx.fill()
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center'
      ctx.font = `400 ${fs}px "Saira Stencil One", Impact, sans-serif`; ctx.fillStyle = s ? '#231f12' : PAL.khaki; ctx.fillText(sq.key, x + 10, y + 1)
      ctx.font = `600 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'left'
      ctx.fillStyle = sq.order.type === 'attack' ? '#e27a3b' : sq.order.type === 'recon' ? '#9fb7c9' : '#e6d39e'; ctx.fillText(st, x + 24, y + 1)
      ctx.fillStyle = scol; ctx.fillText(status, x + 24 + w1 + 8, y + 1)
      const ex = x + w - 11
      if (seen) { ctx.strokeStyle = '#e27a3b'; ctx.fillStyle = '#e27a3b'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(ex, y, 6, 3.6, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(ex, y, 1.8, 0, 7); ctx.fill() }
      else { ctx.strokeStyle = '#7f7a66'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(ex - 6, y - 1); ctx.quadraticCurveTo(ex, y + 4, ex + 6, y - 1); ctx.stroke() }
      ctx.strokeStyle = 'rgba(24,26,19,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, y + h / 2); ctx.lineTo(p.x, p.y - 8); ctx.stroke()
      this.tagRects.push({ sq, x, y: y - h / 2, w, h })
    }
    ctx.font = `700 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (const co of this.callouts) {
      const age = sim.t - co.t0; if (age > 2.4 || age < 0) continue
      const p = this.w2s(co.x, co.y), a = age < 1.6 ? 1 : 1 - (age - 1.6) / 0.8, yy = p.y - 16 - age * 10
      ctx.globalAlpha = a; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(20,22,16,.85)'; ctx.strokeText(co.text, p.x, yy); ctx.fillStyle = co.col; ctx.fillText(co.text, p.x, yy); ctx.globalAlpha = 1
    }
    this.callouts = this.callouts.filter(c => sim.t - c.t0 < 2.4)
    if (armed && this.mouse) { const p = this.w2s(this.mouse.x, this.mouse.y); ctx.strokeStyle = '#e27a3b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, 7); ctx.moveTo(p.x - 20, p.y); ctx.lineTo(p.x + 20, p.y); ctx.moveTo(p.x, p.y - 20); ctx.lineTo(p.x, p.y + 20); ctx.stroke() }
  }
}

const ICON: Record<string, (c: CanvasRenderingContext2D, x: number, y: number) => void> = {
  move: (c, x, y) => { c.beginPath(); c.moveTo(x - 6, y - 4); c.lineTo(x, y + 3); c.lineTo(x + 6, y - 4); c.stroke() },
  attack: (c, x, y) => { c.beginPath(); c.arc(x, y, 7, 0, 7); c.moveTo(x - 11, y); c.lineTo(x - 3, y); c.moveTo(x + 3, y); c.lineTo(x + 11, y); c.moveTo(x, y - 11); c.lineTo(x, y - 3); c.moveTo(x, y + 3); c.lineTo(x, y + 11); c.stroke() },
  defend: (c, x, y) => { c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y - 7); c.lineTo(x + 7, y + 1); c.lineTo(x, y + 8); c.lineTo(x - 7, y + 1); c.closePath(); c.stroke() },
  recon: (c, x, y) => { c.beginPath(); c.ellipse(x, y, 9, 5, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill() },
  fallback: (c, x, y) => { c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x, y + 6); c.moveTo(x - 5, y + 1); c.lineTo(x, y + 6); c.lineTo(x + 5, y + 1); c.stroke() },
}
