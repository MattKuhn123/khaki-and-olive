// Sound: everything is generated with Web Audio, nothing downloaded.
// Ported from the prototype: retro sfx, a garbled walkie-talkie voice, and Matt's BeepBox music.
import { MusicDirector } from './music-director'
import songs from './songs.json'

type Song = { hash: string; layers?: Record<string, number[]> }
const SONGS = songs as Record<string, Song>

export const AUD = {
  ctx: null as AudioContext | null, on: true, noise: null as AudioBuffer | null, master: null as GainNode | null, rbus: null as AudioNode | null,
  lastShot: 0, lastBoom: 0, lastSpark: 0, lastFlame: 0, radioBusy: 0,
}
try { AUD.on = localStorage.getItem('kao-sound') !== 'off' } catch (_) { /* private mode */ }

export function audioInit() {
  try {
    if (AUD.ctx) { if (AUD.ctx.state === 'suspended') AUD.ctx.resume(); return }
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return
    const c = (AUD.ctx = new AC()), len = c.sampleRate, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    AUD.noise = b; AUD.master = c.createGain(); AUD.master.gain.value = 0.55
    const comp = c.createDynamicsCompressor(); AUD.master.connect(comp); comp.connect(c.destination)
    // Radio bus: narrow walkie-talkie band plus a little crunch, so chatter sounds like an old field set.
    const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), sh = c.createWaveShaper(), rg = c.createGain()
    hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 2.5
    const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const xx = i / 511.5 - 1; curve[i] = Math.tanh(xx * 3.2) }
    sh.curve = curve; rg.gain.value = 0.6; hp.connect(lp); lp.connect(sh); sh.connect(rg); rg.connect(AUD.master); AUD.rbus = hp
  } catch (_) { AUD.ctx = null }
}
const ok = () => AUD.on && AUD.ctx && AUD.ctx.state === 'running'

function nz(t0: number, dur: number, freq: number, q: number, vol: number, type?: BiquadFilterType, sweepTo?: number | null, dest?: AudioNode) {
  const c = AUD.ctx!, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  src.buffer = AUD.noise; f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t0); if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur); f.Q.value = q
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur)
  src.connect(f); f.connect(g); g.connect(dest || AUD.master!); src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05)
}
function tn(t0: number, dur: number, f0: number, f1: number, vol: number, type?: OscillatorType, dest?: AudioNode) {
  const c = AUD.ctx!, o = c.createOscillator(), g = c.createGain()
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur)
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g); g.connect(dest || AUD.master!); o.start(t0); o.stop(t0 + dur + 0.05)
}

/** v: volume multiplier (quieter when off screen). */
export function sfx(kind: string, v = 1, r = 44) {
  if (!ok()) return
  try {
    const now = AUD.ctx!.currentTime
    if (kind === 'rifle' || kind === 'mg') { if (now - AUD.lastShot < 0.045) return; AUD.lastShot = now }
    if (kind === 'boom') { if (now - AUD.lastBoom < 0.04) return; AUD.lastBoom = now }
    if (kind === 'spark') { if (now - AUD.lastSpark < 0.06) return; AUD.lastSpark = now }
    if (kind === 'flame') { if (now - AUD.lastFlame < 0.2) return; AUD.lastFlame = now }
    if (kind === 'rifle') { nz(now, 0.09, 1700 + Math.random() * 700, 0.9, 0.32 * v); tn(now, 0.05, 700, 200, 0.05 * v, 'square') }
    else if (kind === 'mg') nz(now, 0.06, 1100 + Math.random() * 300, 1, 0.28 * v)
    else if (kind === 'cannon') { nz(now, 0.4, 700, 0.7, 0.6 * v, 'lowpass', 80); tn(now, 0.32, 120, 40, 0.5 * v) }
    else if (kind === 'boom') { const big = Math.min(1.4, Math.max(0.7, r / 44)); nz(now, 1.1 * big, 1500, 0.5, 0.9 * v, 'lowpass', 55); tn(now, 0.6 * big, 95, 28, 0.75 * v) }
    else if (kind === 'spark') { tn(now, 0.08, 3200 + Math.random() * 800, 2400, 0.06 * v, 'triangle'); tn(now + 0.01, 0.12, 5200, 4300, 0.03 * v, 'sine') }
    else if (kind === 'rocket') { nz(now, 0.7, 900, 0.6, 0.35 * v, 'bandpass', 2600); tn(now, 0.08, 220, 90, 0.2 * v) }
    else if (kind === 'flame') { nz(now, 0.35, 500, 0.5, 0.25 * v, 'lowpass', 1400); nz(now, 0.3, 2400, 0.8, 0.05 * v, 'bandpass', 1200) }
    else if (kind === 'grenade') { tn(now, 0.05, 900, 600, 0.05 * v, 'square') }
    else if (kind === 'engine') { const c = AUD.ctx!, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(55, now); o.frequency.linearRampToValueAtTime(75, now + 1.2); fl.type = 'lowpass'; fl.frequency.value = 300; g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.18, now + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6); o.connect(fl); fl.connect(g); g.connect(AUD.master!); o.start(now); o.stop(now + 1.7) }
    else if (kind === 'whoosh') { nz(now, 1.0, 400, 0.6, 0.5 * v, 'lowpass', 1600); nz(now + 0.05, 1.4, 2500, 0.8, 0.12 * v, 'bandpass', 900) }
    else if (kind === 'pop') { for (let i = 0; i < 4; i++) { tn(now + i * 0.18, 0.06, 300, 120, 0.2 * v); nz(now + i * 0.18 + 0.02, 0.8, 1800, 0.5, 0.06 * v, 'bandpass', 600) } }
    else if (kind === 'drone') { const c = AUD.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(220, now); o.frequency.linearRampToValueAtTime(240, now + 2.5); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.05, now + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6); o.connect(g); g.connect(AUD.master!); o.start(now); o.stop(now + 2.7) }
    else if (kind === 'sizzle') nz(now, 0.7, 5200, 1.5, 0.05 * v, 'bandpass', 2400)
    else if (kind === 'whistle') tn(now, 1.05, 1800, 450, 0.04 * v)
    else if (kind === 'plane') {
      const c = AUD.ctx!, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain()
      o.type = 'sawtooth'; o.frequency.setValueAtTime(170, now); o.frequency.exponentialRampToValueAtTime(80, now + 1.7)
      fl.type = 'lowpass'; fl.frequency.value = 650; g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.22, now + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9)
      o.connect(fl); fl.connect(g); g.connect(AUD.master!); o.start(now); o.stop(now + 2)
    }
  } catch (_) { /* audio is best effort */ }
}

// Garbled radio voice: a buzzy "throat" through a jumping vowel filter, one blob per syllable. No real words.
const VOICE: Record<string, number> = { HQ: 92, Alpha: 128, Bravo: 112, Para: 138, MG: 104, Bazooka: 118, Tank: 84, Flame: 96 }
export function radioVoice(from: string, text: string, cmd = false) {
  if (!ok() || !AUD.rbus) return
  try {
    const c = AUD.ctx!, bus = AUD.rbus, now = c.currentTime
    const t0 = Math.max(now, AUD.radioBusy)
    if (t0 - now > 1.2) { tn(now, 0.04, 1400, 1400, 0.04, 'square', bus); return }
    const urgent = /!/.test(text), words = text.split(/\s+/).length
    const base = (VOICE[from.split(' ')[0]] || 120) * (urgent ? 1.18 : 1) * (0.96 + Math.random() * 0.08)
    const syl = Math.min(16, Math.max(4, Math.round(words * 1.6))), rate = urgent ? 0.085 : 0.105
    tn(t0, 0.012, 2400, 2400, 0.12, 'square', bus); nz(t0 + 0.01, 0.09, 2200, 0.8, 0.16, 'bandpass', 1200, bus)
    const start = t0 + 0.09, end = start + syl * rate + 0.05
    nz(start, end - start + 0.08, 1700, 0.6, 0.035, 'bandpass', 1500, bus)
    const pops = Math.round((end - start) * 9)
    for (let i = 0; i < pops; i++) nz(start + Math.random() * (end - start), 0.015, 3000, 1, 0.08 + Math.random() * 0.08, 'bandpass', null, bus)
    const o = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain()
    o.type = 'sawtooth'; f1.type = 'bandpass'; f1.Q.value = 5; f2.type = 'bandpass'; f2.Q.value = 7
    o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(bus)
    g.gain.setValueAtTime(0.0001, start)
    const V = [[700, 1200], [400, 2000], [300, 2300], [550, 900], [450, 1700], [650, 1600]]
    let t = start
    for (let i = 0; i < syl; i++) {
      const d = rate * (0.7 + Math.random() * 0.6), v = V[(Math.random() * V.length) | 0], last = i === syl - 1
      const pitch = base * (last ? (urgent ? 1.15 : 0.85) : 0.9 + Math.random() * 0.25)
      o.frequency.setValueAtTime(pitch, t); o.frequency.linearRampToValueAtTime(pitch * (0.93 + Math.random() * 0.1), t + d)
      f1.frequency.setValueAtTime(v[0], t); f2.frequency.setValueAtTime(v[1], t)
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(urgent ? 0.95 : 0.75, t + d * 0.25)
      g.gain.linearRampToValueAtTime(0.55, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d * (Math.random() < 0.25 ? 1.35 : 0.98))
      t += d * (Math.random() < 0.2 ? 1.45 : 1)
    }
    o.start(start); o.stop(t + 0.1)
    const tail = Math.max(t, end)
    nz(tail, 0.14, 2500, 0.7, 0.13, 'bandpass', 900, bus)
    tn(tail + 0.02, 0.07, cmd || from === 'HQ' ? 1500 : 1100, cmd || from === 'HQ' ? 1500 : 1100, 0.06, 'square', bus)
    AUD.radioBusy = tail + 0.18
  } catch (_) { /* best effort */ }
}
/** The commander keys the handset: a short chirp before the squad answers. */
export function radioKey() {
  if (!ok() || !AUD.rbus) return
  const c = AUD.ctx!, now = c.currentTime, bus = AUD.rbus; if (AUD.radioBusy - now > 0.6) return
  try { const t0 = Math.max(now, AUD.radioBusy); tn(t0, 0.012, 2600, 2600, 0.12, 'square', bus); nz(t0 + 0.01, 0.07, 2400, 0.8, 0.12, 'bandpass', 1400, bus); tn(t0 + 0.09, 0.05, 1500, 1500, 0.06, 'square', bus); AUD.radioBusy = t0 + 0.32 } catch (_) { /* */ }
}

// ---------------- Music ----------------
export const MUS = { md: null as MusicDirector | null, level: 'hi' as 'hi' | 'lo' | 'off', want: null as string | null, playing: null as string | null, x: 0, combatUntil: 0 }
const MUS_VOL = { hi: 0.7, lo: 0.35, off: 0 }
try { const v = localStorage.getItem('kao-music'); if (v === 'hi' || v === 'lo' || v === 'off') MUS.level = v } catch (_) { /* */ }
const musicOK = () => AUD.on && MUS.level !== 'off' && AUD.ctx && AUD.ctx.state !== 'closed'
export function musicSync() {
  try {
    if (!musicOK()) { if (MUS.md && MUS.playing) MUS.md.stop(); MUS.playing = null; if (MUS.want === 'stinger') MUS.want = null; return }
    if (!MUS.md) MUS.md = new MusicDirector(AUD.ctx!, AUD.ctx!.destination)
    MUS.md.setVolume(MUS_VOL[MUS.level])
    if (MUS.want && MUS.want !== 'stinger' && MUS.playing !== MUS.want) { const s = SONGS[MUS.want]; MUS.md.playTheme(s.hash, s.layers); MUS.x = 0; MUS.md.setIntensity(0); MUS.playing = MUS.want }
    else if (!MUS.want && MUS.playing) { MUS.md.stop(); MUS.playing = null }
  } catch (_) { MUS.playing = null }
}
export function musicTheme(theme: string) { MUS.want = theme; MUS.playing = MUS.playing === MUS.want ? null : MUS.playing; MUS.combatUntil = 0; musicSync() }
export function musicStop() { MUS.want = null; musicSync() }
export function musicSting(win: boolean) { if (!MUS.md || !MUS.playing) return; try { MUS.md.playStinger(SONGS[win ? 'victory' : 'defeat'].hash); MUS.want = MUS.playing = 'stinger' } catch (_) { /* */ } }
/** hot: an olive soldier is in sight or someone fired lately. t: game time. */
export function musicTick(hot: boolean, t: number, live: boolean) {
  const md = MUS.md; if (!md || !MUS.playing) return
  if (MUS.playing === 'stinger') { if (!md.stinger) { md.stop(); MUS.playing = MUS.want = null } return }
  if (live) {
    if (hot) MUS.combatUntil = t + 8
    const x = t < MUS.combatUntil ? 1 : 0
    if (x !== MUS.x) { MUS.x = x; md.setIntensity(x) }
  }
  const now = AUD.ctx!.currentTime; if (AUD.radioBusy > now) md.duckFor(AUD.radioBusy - now + 0.2, 0.4)
}
export function cycleMusic() { MUS.level = ({ hi: 'lo', lo: 'off', off: 'hi' } as const)[MUS.level]; try { localStorage.setItem('kao-music', MUS.level) } catch (_) { /* */ } if (AUD.on) audioInit(); musicSync() }
export function toggleSound() { AUD.on = !AUD.on; try { localStorage.setItem('kao-sound', AUD.on ? 'on' : 'off') } catch (_) { /* */ } if (AUD.on) audioInit(); musicSync() }
