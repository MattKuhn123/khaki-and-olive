// Sound: everything is generated with Web Audio, nothing downloaded.
// Ported from the prototype: retro sfx, a garbled walkie-talkie voice, and Matt's BeepBox music.
import { MusicDirector } from './music-director'
import songs from './songs.json'
import { MASTER, RADIO, SOUNDS, type HumLayer } from '../data/sounds'

type Song = { hash: string; layers?: Record<string, number[]> }
const SONGS = songs as Record<string, Song>

export const AUD = {
  ctx: null as AudioContext | null, on: true, noise: null as AudioBuffer | null, master: null as GainNode | null, rbus: null as AudioNode | null,
  last: {} as Record<string, number>, radioBusy: 0, radioNodes: null as null | { hp: BiquadFilterNode; lp: BiquadFilterNode; sh: WaveShaperNode; rg: GainNode },
}
try { AUD.on = localStorage.getItem('kao-sound') !== 'off' } catch (_) { /* private mode */ }

export function audioInit() {
  try {
    if (AUD.ctx) { if (AUD.ctx.state === 'suspended') AUD.ctx.resume(); return }
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return
    const c = (AUD.ctx = new AC()), len = c.sampleRate, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    AUD.noise = b; AUD.master = c.createGain(); AUD.master.gain.value = MASTER.volume
    const comp = c.createDynamicsCompressor(); AUD.master.connect(comp); comp.connect(c.destination)
    // Radio bus: narrow walkie-talkie band plus a little crunch, so chatter sounds like an old field set.
    const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), sh = c.createWaveShaper(), rg = c.createGain()
    hp.type = 'highpass'; lp.type = 'lowpass'; AUD.radioNodes = { hp, lp, sh, rg }; applyRadio()
    hp.connect(lp); lp.connect(sh); sh.connect(rg); rg.connect(AUD.master); AUD.rbus = hp
  } catch (_) { AUD.ctx = null }
}
/** Push RADIO and MASTER settings into the live audio graph (the sound lab calls this as sliders move). */
export function applyRadio() {
  const n = AUD.radioNodes; if (!n) return
  n.hp.frequency.value = RADIO.low; n.lp.frequency.value = RADIO.high; n.lp.Q.value = RADIO.ring; n.rg.gain.value = RADIO.volume
  const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const xx = i / 511.5 - 1; curve[i] = Math.tanh(xx * Math.max(0.1, RADIO.crunch)) }
  n.sh.curve = curve
  if (AUD.master) AUD.master.gain.value = MASTER.volume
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

/** Play a sound from SOUNDS (data/sounds.ts). v: volume multiplier (quieter when off screen); r: blast radius for explosions. */
export function sfx(kind: string, v = 1, r = 44) {
  const S = SOUNDS[kind]
  if (!ok() || !S) return
  try {
    const now = AUD.ctx!.currentTime, key = kind === 'mg' ? 'rifle' : kind // rifles and MGs share one limiter
    if (S.gap) { if (now - (AUD.last[key] ?? -1) < S.gap) return; AUD.last[key] = now }
    const big = Math.min(1.4, Math.max(0.7, r / 44)), vol = v * S.volume
    for (let i = 0; i < (S.repeat ?? 1); i++) for (const L of S.layers) {
      const t0 = now + i * (S.every ?? 0) + (L.at ?? 0)
      if (L.k === 'noise') nz(t0, L.dur * (L.blast ? big : 1), L.freq + Math.random() * (L.jitter ?? 0), L.q, L.vol * vol, L.filter, L.sweep ?? null)
      else if (L.k === 'tone') tn(t0, L.dur * (L.blast ? big : 1), L.f0 + Math.random() * (L.jitter ?? 0), L.f1, L.vol * vol, L.wave)
      else hum(t0, L, S.volume) // motors play at full volume wherever they are, as before
    }
  } catch (_) { /* audio is best effort */ }
}
function hum(t0: number, L: HumLayer, v: number) {
  const c = AUD.ctx!, o = c.createOscillator(), g = c.createGain()
  o.type = L.wave; o.frequency.setValueAtTime(L.f0, t0)
  if (L.glide === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(20, L.f1), t0 + L.slide); else o.frequency.linearRampToValueAtTime(L.f1, t0 + L.slide)
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, L.vol * v), t0 + L.attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + L.dur)
  if (L.lowpass) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = L.lowpass; o.connect(fl); fl.connect(g) } else o.connect(g)
  g.connect(AUD.master!); o.start(t0); o.stop(t0 + L.dur + 0.1)
}

// Garbled radio voice: a buzzy "throat" through a jumping vowel filter, one blob per syllable. No real words.
export function radioVoice(from: string, text: string, cmd = false, vol = 1) {
  if (!ok() || !AUD.rbus) return
  try {
    const c = AUD.ctx!, bus = AUD.rbus, now = c.currentTime
    const t0 = Math.max(now, AUD.radioBusy)
    if (t0 - now > 1.2) { tn(now, 0.04, 1400, 1400, 0.04, 'square', bus); return }
    const urgent = /!/.test(text), words = text.split(/\s+/).length
    const base = (RADIO.voices[from.split(' ')[0]] || RADIO.otherVoice) * (urgent ? RADIO.urgentPitch : 1) * (0.96 + Math.random() * 0.08)
    const syl = Math.min(16, Math.max(4, Math.round(words * 1.6))), rate = urgent ? RADIO.urgent : RADIO.syllable
    tn(t0, 0.012, 2400, 2400, 0.12 * vol, 'square', bus); nz(t0 + 0.01, 0.09, 2200, 0.8, 0.16 * vol, 'bandpass', 1200, bus)
    const start = t0 + 0.09, end = start + syl * rate + 0.05
    nz(start, end - start + 0.08, 1700, 0.6, 0.035 * vol, 'bandpass', 1500, bus)
    const pops = Math.round((end - start) * 9)
    for (let i = 0; i < pops; i++) nz(start + Math.random() * (end - start), 0.015, 3000, 1, (0.08 + Math.random() * 0.08) * vol, 'bandpass', null, bus)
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
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((urgent ? 0.95 : 0.75) * vol, t + d * 0.25)
      g.gain.linearRampToValueAtTime(0.55 * vol, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d * (Math.random() < 0.25 ? 1.35 : 0.98))
      t += d * (Math.random() < 0.2 ? 1.45 : 1)
    }
    o.start(start); o.stop(t + 0.1)
    const tail = Math.max(t, end)
    nz(tail, 0.14, 2500, 0.7, 0.13 * vol, 'bandpass', 900, bus)
    tn(tail + 0.02, 0.07, cmd || from === 'CMD' ? 1500 : 1100, cmd || from === 'CMD' ? 1500 : 1100, 0.06 * vol, 'square', bus)
    AUD.radioBusy = tail + 0.18
  } catch (_) { /* best effort */ }
}
/** Two quick high-low beeps before a red line: a flare, armor, an objective slipping. */
export function radioAlarm() {
  if (!ok() || !AUD.rbus) return
  try {
    const c = AUD.ctx!, now = c.currentTime, t0 = Math.max(now, Math.min(AUD.radioBusy, now + 0.3)), f = RADIO.alarm, v = RADIO.alarmVolume
    for (let i = 0; i < 2; i++) { tn(t0 + i * 0.2, 0.08, f * 1.25, f * 1.25, v, 'square', AUD.master!); tn(t0 + i * 0.2 + 0.09, 0.08, f, f, v, 'square', AUD.master!) }
    AUD.radioBusy = Math.max(AUD.radioBusy, t0 + 0.42)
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
    if (!musicOK()) { if (MUS.md && MUS.playing) MUS.md.stop(); MUS.playing = null; if (MUS.want === 'stinger' || MUS.want === 'outro') MUS.want = null; return }
    if (!MUS.md) MUS.md = new MusicDirector(AUD.ctx!, AUD.ctx!.destination)
    MUS.md.setVolume(MUS_VOL[MUS.level])
    if (MUS.want && MUS.want !== 'stinger' && MUS.want !== 'outro' && MUS.playing !== MUS.want) { const s = SONGS[MUS.want]; MUS.md.playTheme(s.hash, s.layers); MUS.x = 0; MUS.md.setIntensity(0); MUS.playing = MUS.want }
    else if (!MUS.want && MUS.playing) { MUS.md.stop(); MUS.playing = null }
  } catch (_) { MUS.playing = null }
}
export function musicTheme(theme: string) { MUS.want = theme; MUS.playing = MUS.playing === MUS.want ? null : MUS.playing; MUS.combatUntil = 0; musicSync() }
/** Leaves a closing outro ringing out: menus that open while it plays don't cut it off. */
export function musicStop() { if (MUS.playing === 'outro') return; MUS.want = null; musicSync() }
/** Title screen: a theme at full strength (every layer in). */
export function musicTitle(theme: string) { musicTheme(theme); try { MUS.md?.setIntensity(1); MUS.md?._retarget(true) } catch (_) { /* */ } }
/** End the playing theme with its own outro: finish the bar, jump to bar `from`, stop at bar `to` (0-based). */
export function musicOutro(from: number, to: number) { if (!MUS.md || !MUS.playing || MUS.playing === 'stinger') return; try { MUS.md.playOutro(from, to); MUS.want = MUS.playing = 'outro' } catch (_) { /* */ } }
export function musicSting(win: boolean) { if (!MUS.md || !MUS.playing) return; try { MUS.md.playStinger(SONGS[win ? 'victory' : 'defeat'].hash); MUS.want = MUS.playing = 'stinger' } catch (_) { /* */ } }
/** hot: an olive soldier is in sight or someone fired lately. t: game time. */
export function musicTick(hot: boolean, t: number, live: boolean) {
  const md = MUS.md; if (!md || !MUS.playing) return
  if (MUS.playing === 'stinger') { if (!md.stinger) { md.stop(); MUS.playing = MUS.want = null } return }
  if (MUS.playing === 'outro') { if (!md.layers.length || (md.outroFading && md.layers.every((l: any) => l.gain === 0))) { md.stop(); MUS.playing = MUS.want = null } return }
  if (live) {
    if (hot) MUS.combatUntil = t + 8
    const x = t < MUS.combatUntil ? 1 : 0
    if (x !== MUS.x) { MUS.x = x; md.setIntensity(x) }
  }
  const now = AUD.ctx!.currentTime; if (AUD.radioBusy > now) md.duckFor(AUD.radioBusy - now + 0.2, 0.4)
}
export function cycleMusic() { MUS.level = ({ hi: 'lo', lo: 'off', off: 'hi' } as const)[MUS.level]; try { localStorage.setItem('kao-music', MUS.level) } catch (_) { /* */ } if (AUD.on) audioInit(); musicSync() }
export function toggleSound() { AUD.on = !AUD.on; try { localStorage.setItem('kao-sound', AUD.on ? 'on' : 'off') } catch (_) { /* */ } if (AUD.on) audioInit(); musicSync() }
