// What the films after a lost battle share (ui/loss-film.ts plays them, one act per ground: ui/loss-desert.ts and so on):
// small timing helpers, our side's look, the flag, and the effects: dust, sparks, splashes, flashes, tumbling men.
//
// Units: 1 = one unit of the stage; y = 0 is the line the men stand on, up is negative.
import * as F from '../render/figures'
import { khaki, put, rng, type G } from './scene-paint'

export const TAU = Math.PI * 2
export interface Ground { far: string; near: string; stone: string; dust: string }
/** How each ground looks: the ground near and far, its stones, the dust it throws up. */
export const GROUND: Record<string, Ground> = {
  desert: { far: '#e0ae6c', near: '#a9692f', stone: '#8d5a30', dust: '226,190,136' },
  swamp: { far: '#67654a', near: '#2c2619', stone: '#29261a', dust: '150,146,116' },
  alpine: { far: '#eef2f5', near: '#9fb0be', stone: '#75838f', dust: '240,245,250' },
  urban: { far: '#6a5850', near: '#2b2220', stone: '#241c1b', dust: '158,136,124' },
}
/** Sounds a film asks for: the name of a sound (data/sounds.ts), how loud, how big. */
export type Cue = (sound: string, v?: number, r?: number) => void
/** One ground's film. */
export interface Act {
  /** the moment its picture in the Theater shows, in seconds: before it all goes wrong */
  still: number
  /** its sounds: when, which, how loud, how big */
  cues: [number, string, number, number][]
  /** the camera: when, where it looks, how many units wide it sees (laptop); then the same for an upright phone */
  cam: [number, number, number, number, number][]
  /** the picture shakes: when, for how long, how hard; and flashes white: when, for how long, how bright */
  jolts: [number, number, number][]
  flashes: [number, number, number][]
  /** the ground's colours, where they aren't the army men game's (GROUND) */
  look?: Ground
  /** paints the ground (a sheet from x -800 to 900, y -110 to 350, already moved so 0,0 is the stage's); left out: bare ground with craters */
  ground?(S: Stage, g: G): void
  /** how far above the stage line that sheet reaches (left out: 110, the horizon): more where buildings stand on it */
  above?: number
  /** what lies about on the ground from the start, painted once with it */
  marks?(S: Stage, g: G): void
  /** everything that moves, drawn every frame */
  stage(S: Stage, g: G, t: number): void
}

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
/** How far through a..b the time is, 0 to 1. */
export const at = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const ease = (p: number) => p * p * (3 - 2 * p)
export const mix = (a: number, b: number, p: number) => a + (b - a) * p
/** Man, tank and flagpole size on the stage. */
export const K = 3.3, TANK = 3.4, POLE_H = 184
let ourPal: F.Pal | null = null
export const ourP = () => (ourPal ??= khaki())
export function glow(g: G, x: number, y: number, r: number) {
  const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(255,248,214,1)'); f.addColorStop(0.4, 'rgba(255,190,80,.85)'); f.addColorStop(1, 'rgba(255,110,40,0)')
  g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
}

export class Stage {
  constructor(readonly ground: Ground) {}
  /** One of our men, his feet at x,y. */
  man(g: G, x: number, y: number, kind: F.FigKind, flip = false, view: F.View = 'side', prone = false) { this.shadow(g, x, y); put(g, x, y, K, flip, () => F.figure(kind, view, prone, ourP())); F.sunFrom('right') }
  /** One of our men in the air or tipped over: turned by rot about his middle, which is at x,y. */
  tumble(g: G, x: number, y: number, kind: F.FigKind, rot: number, flip = false) { g.save(); g.translate(x, y); g.rotate(rot); put(g, 0, 11 * K, K, flip, () => F.figure(kind, 'side', false, ourP())); g.restore(); F.sunFrom('right') }
  /** Our tank, its hull and turret turned to an angle (0 = right). */
  tank(g: G, x: number, y: number, hull: number, turret: number, kick = 0, melt = 0, k = TANK) { put(g, x, y, k, false, () => F.drawTank(hull, turret, ourP(), 0, kick, melt)); F.sunFrom('right') }
  hat(g: G, x: number, y: number, rot = 0, k = K) { put(g, x, y, k, false, () => F.drawHelmet(ourP()), rot); F.sunFrom('right') }
  shadow(g: G, x: number, y: number, r = 25) { g.fillStyle = 'rgba(30,18,10,.28)'; g.beginPath(); g.ellipse(x - r * 0.25, y + 1, r * 1.15, r * 0.27, 0, 0, TAU); g.fill() }
  /** The pole and our flag, its foot at 0,0. */
  pole(g: G, t: number) {
    g.strokeStyle = '#241a12'; g.lineWidth = 6.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -POLE_H); g.stroke()
    g.strokeStyle = '#8a6d47'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -POLE_H); g.stroke()
    g.fillStyle = '#d9b44a'; g.beginPath(); g.arc(0, -POLE_H - 3, 5, 0, TAU); g.fill()
    g.save(); g.translate(0, -POLE_H + 8); this.flag(g, t, 1); g.restore()
  }
  /** Our flag, a star on khaki, flying off to the left of the pole; the ends ripple. */
  flag(g: G, t: number, wave: number) {
    const w = 92, h = 58, n = 12, dy = (x: number) => Math.sin(x / 15 + t * 6) * 4.5 * wave * (x / w), P = ourP()
    const strip = (y0: number, y1: number, c: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) { const x = i / n * w; g.lineTo(-x, y0 + dy(x)) } for (let i = n; i >= 0; i--) { const x = i / n * w; g.lineTo(-x, y1 + dy(x)) } g.closePath(); g.fill() }
    strip(-1.5, h + 1.5, '#1c1c14'); strip(0, h, P.col); strip(0, h * 0.17, '#7c3b26'); strip(h * 0.83, h, '#7c3b26')
    const cx = -w * 0.5, cy = h * 0.5 + dy(w * 0.5); g.fillStyle = '#f0e4bd'; g.strokeStyle = '#33261a'; g.lineWidth = 2; g.beginPath()
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? 6.2 : 15; g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) }
    g.closePath(); g.fill(); g.stroke()
  }

  // ---- small effects
  /** Dust thrown out from x,y; p = how far through its life. */
  puff(g: G, x: number, y: number, r: number, p: number, seed: number) {
    if (p <= 0 || p >= 1) return
    const R = rng(seed), C = this.ground, o = 1 - (1 - p) ** 3
    for (let i = 0; i < 18; i++) { const a = R() * TAU, d = r * (0.4 + R()) * o; g.fillStyle = `rgba(${C.dust},${0.6 * (1 - p)})`; g.beginPath(); g.arc(x + Math.cos(a) * d * 1.5, y - Math.abs(Math.sin(a)) * d * 0.7, r * (0.22 + R() * 0.3) * (0.5 + o * 0.7), 0, TAU); g.fill() }
  }
  sparks(g: G, x: number, y: number, p: number) {
    if (p >= 1) return
    const R = rng(4); g.strokeStyle = `rgba(255,226,130,${1 - p})`; g.lineWidth = 3; g.lineCap = 'round'
    for (let i = 0; i < 11; i++) { const a = -Math.PI * R(), d = 14 + 52 * p * (0.5 + R()); g.beginPath(); g.moveTo(x + Math.cos(a) * d * 0.6, y + Math.sin(a) * d * 0.6); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); g.stroke() }
  }
  chips(g: G, x: number, y: number, s: number, n: number, v: number, col: string, seed: number) {
    const R = rng(seed); g.fillStyle = col
    for (let i = 0; i < n; i++) { const a = -Math.PI * (0.05 + R() * 0.9), vv = v * (0.4 + R() * 0.7), L = 8 + R() * 16, turn = (R() - 0.5) * 18, yy = y + Math.sin(a) * vv * s + 260 * s * s; if (yy > 16) continue; g.save(); g.translate(x + Math.cos(a) * vv * s, yy); g.rotate(turn * s); g.fillRect(-L / 2, -2.5, L, 5); g.restore() }
  }
  /** Water thrown up at x,y; s = seconds since, r = how big. */
  splash(g: G, x: number, y: number, r: number, s: number, seed = 1) {
    if (s <= 0 || s > 1.6) return
    const R = rng(seed), q = 0.1 + s / 1.45, n = 18 + Math.round(r / 5)
    g.strokeStyle = `rgba(232,244,246,${0.7 * clamp(1.25 - q)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r * (0.4 + q * 1.3), r * (0.1 + q * 0.26), 0, 0, TAU); g.stroke()
    if (q >= 1) return
    for (let i = 0; i < n; i++) { const a = -Math.PI * (0.18 + R() * 0.64), v = 0.45 + R() * 0.6, d = r * (0.1 + R() * 0.08) * (1 - q * 0.6), px = x + Math.cos(a) * v * r * 1.5 * q, py = y + Math.sin(a) * v * r * 2.1 * 4 * q * (1 - q) * 0.7; g.fillStyle = R() < 0.45 ? `rgba(244,251,252,${0.95 - q * 0.5})` : `rgba(158,196,204,${0.85 - q * 0.5})`; g.beginPath(); g.arc(px, py, d, 0, TAU); g.fill() }
  }
}
