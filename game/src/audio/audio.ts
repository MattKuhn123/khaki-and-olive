// Sound: everything is generated with Web Audio, nothing downloaded.
// Ported from the prototype: retro sfx, a garbled walkie-talkie voice, and Matt's BeepBox music.
import { MusicDirector } from './music-director'
import { STINGS } from '../data/songs'
import { themeOf } from './theme'
import { MASTER, RADIO, SOUNDS, type HumLayer } from '../data/sounds'
import { radioLength } from './radio-length'
import type { RadioKind } from '../sim/types'


export const AUD = {
  ctx: null as AudioContext | null, on: true, noise: null as AudioBuffer | null, master: null as GainNode | null, rbus: null as AudioNode | null, sfxOut: null as GainNode | null, radioOut: null as GainNode | null,
  last: {} as Record<string, number>, radioBusy: 0, radioNodes: null as null | { hp: BiquadFilterNode; lp: BiquadFilterNode; sh: WaveShaperNode; rg: GainNode },
}
try { AUD.on = localStorage.getItem('kao-sound') !== 'off' } catch (_) { /* private mode */ }

export function audioInit() {
  try {
    // not just 'suspended': a call or Siri leaves an iPhone's sound 'interrupted'
    if (AUD.ctx) { if (AUD.ctx.state !== 'running') AUD.ctx.resume().catch(() => {}); return }
    // iPhones hush web sound while the silent switch is on, unless the page says it plays sound like a video does (iOS 17+)
    try { const s = (navigator as any).audioSession; if (s) s.type = 'playback' } catch (_) { /* */ }
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return
    const c = (AUD.ctx = new AC()), len = c.sampleRate, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    AUD.noise = b; AUD.master = c.createGain(); AUD.master.gain.value = MASTER.volume
    const comp = c.createDynamicsCompressor(); AUD.master.connect(comp); comp.connect(c.destination)
    // Settings: effects and radio each get their own level, like music (loud / quiet / off).
    AUD.sfxOut = c.createGain(); AUD.sfxOut.connect(AUD.master); AUD.sfxOut.gain.value = CH_VOL[LEV.sfx]
    AUD.radioOut = c.createGain(); AUD.radioOut.connect(AUD.master); AUD.radioOut.gain.value = CH_VOL[LEV.radio]
    // Radio bus: narrow walkie-talkie band plus a little crunch, so chatter sounds like an old field set.
    const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), sh = c.createWaveShaper(), rg = c.createGain()
    hp.type = 'highpass'; lp.type = 'lowpass'; AUD.radioNodes = { hp, lp, sh, rg }; applyRadio()
    hp.connect(lp); lp.connect(sh); sh.connect(rg); rg.connect(AUD.radioOut); AUD.rbus = hp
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
/** Effects and radio chatter each have their own level, saved on this device (music has its own, below). */
export type Level = 'hi' | 'lo' | 'off'
const CH_VOL: Record<Level, number> = { hi: 1, lo: 0.5, off: 0 }
export const LEV = { sfx: 'hi' as Level, radio: 'hi' as Level }
try { for (const k of ['sfx', 'radio'] as const) { const v = localStorage.getItem('kao-' + k); if (v === 'hi' || v === 'lo' || v === 'off') LEV[k] = v } } catch (_) { /* private mode */ }
export function cycleLevel(k: 'sfx' | 'radio') {
  LEV[k] = ({ hi: 'lo', lo: 'off', off: 'hi' } as const)[LEV[k]]; try { localStorage.setItem('kao-' + k, LEV[k]) } catch (_) { /* */ }
  if (AUD.on) audioInit(); const g = k === 'sfx' ? AUD.sfxOut : AUD.radioOut; if (g) g.gain.value = CH_VOL[LEV[k]]
}
const ok = () => AUD.on && AUD.ctx && AUD.ctx.state === 'running'

function nz(t0: number, dur: number, freq: number, q: number, vol: number, type?: BiquadFilterType, sweepTo?: number | null, dest?: AudioNode) {
  const c = AUD.ctx!, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  src.buffer = AUD.noise; f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t0); if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur); f.Q.value = q
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur)
  src.connect(f); f.connect(g); g.connect(dest || AUD.sfxOut!); src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05)
}
function tn(t0: number, dur: number, f0: number, f1: number, vol: number, type?: OscillatorType, dest?: AudioNode) {
  const c = AUD.ctx!, o = c.createOscillator(), g = c.createGain()
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur)
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g); g.connect(dest || AUD.sfxOut!); o.start(t0); o.stop(t0 + dur + 0.05)
}

/** Play a sound from SOUNDS (data/sounds.ts). v: volume multiplier (quieter when off screen); r: blast radius for explosions. */
export function sfx(kind: string, v = 1, r = 44) {
  const S = SOUNDS[kind]
  if (!ok() || !S) return
  try {
    const now = AUD.ctx!.currentTime, key = kind === 'mg' ? 'rifle' : kind === 'mgFoe' ? 'rifleFoe' : kind // rifles and MGs share one limiter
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
  g.connect(AUD.sfxOut!); o.start(t0); o.stop(t0 + L.dur + 0.1)
}

// Garbled radio voice: a buzzy "throat" through a jumping vowel filter, one blob per syllable. No real words.
export function radioVoice(from: string, text: string, cmd = false, vol = 1) {
  if (!ok() || !AUD.rbus) return
  try {
    const c = AUD.ctx!, bus = AUD.rbus, now = c.currentTime
    const t0 = Math.max(now, AUD.radioBusy)
    if (t0 - now > 1.2) { tn(now, 0.04, 1400, 1400, 0.04, 'square', bus); return }
    const { syl, rate, urgent } = radioLength(text)
    const base = (RADIO.voices[from.split(' ')[0]] || RADIO.otherVoice) * (urgent ? RADIO.urgentPitch : 1) * (0.96 + Math.random() * 0.08)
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
      t += d * (Math.random() < RADIO.pauseChance ? RADIO.pause : 1)
    }
    o.start(start); o.stop(t + 0.1)
    const tail = Math.max(t, end)
    nz(tail, 0.14, 2500, 0.7, 0.13 * vol, 'bandpass', 900, bus)
    tn(tail + 0.02, 0.07, cmd || from === 'HQ' ? 1500 : 1100, cmd || from === 'HQ' ? 1500 : 1100, 0.06 * vol, 'square', bus)
    AUD.radioBusy = tail + 0.18
  } catch (_) { /* best effort */ }
}
/** Two quick high-low beeps before a red line: a squad request, armor, an objective slipping. */
export function radioAlarm() {
  if (!ok() || !AUD.rbus) return
  try {
    const c = AUD.ctx!, now = c.currentTime, t0 = Math.max(now, Math.min(AUD.radioBusy, now + 0.3)), f = RADIO.alarm, v = RADIO.alarmVolume
    for (let i = 0; i < 2; i++) { tn(t0 + i * 0.2, 0.08, f * 1.25, f * 1.25, v, 'square', AUD.radioOut!); tn(t0 + i * 0.2 + 0.09, 0.08, f, f, v, 'square', AUD.radioOut!) }
    AUD.radioBusy = Math.max(AUD.radioBusy, t0 + 0.42)
  } catch (_) { /* best effort */ }
}
/** The little sound that opens each kind of radio line, so you know what it is before it is said.
 *  Plays where the radio is free and pushes the voice back until it is done. */
export function radioTag(kind: RadioKind, vol = 1) {
  if (!ok() || !AUD.radioOut) return
  const T = RADIO.tags[kind]; if (!T || T.volume <= 0) return
  try {
    const c = AUD.ctx!, now = c.currentTime, t0 = Math.max(now, Math.min(AUD.radioBusy, now + 0.4)), p = T.pitch, v = T.volume * vol, out = AUD.radioOut
    let end = t0
    if (kind === 'order') { // "roger": two quick notes going up
      tn(t0, 0.05, p, p, v, 'square', out); tn(t0 + 0.06, 0.07, p * 1.5, p * 1.5, v, 'square', out); end = t0 + 0.14
    } else if (kind === 'contact') { // a short burst of far-off gunfire: four cracks, a little uneven
      for (let i = 0; i < 4; i++) { const t = t0 + i * 0.065 + (i % 2) * 0.012; nz(t, 0.05, p * (0.85 + (i % 3) * 0.12), 1.2, v, 'bandpass', p * 0.4, out); tn(t, 0.03, 140, 70, v * 0.6, 'sine', out) }
      end = t0 + 0.3
    } else if (kind === 'loss') { // a low thud, then a tone that sinks
      tn(t0, 0.2, 150, 55, v * 1.6, 'sine', out); nz(t0, 0.12, 300, 0.8, v * 0.7, 'lowpass', 120, out)
      tn(t0 + 0.12, 0.3, p, p * 0.7, v * 0.8, 'triangle', out); end = t0 + 0.44
    } else if (kind === 'arrive') { // a bugle call: da-da-DAA, up a fourth
      tn(t0, 0.06, p, p, v, 'square', out); tn(t0 + 0.08, 0.06, p, p, v, 'square', out); tn(t0 + 0.16, 0.2, p * 4 / 3, p * 4 / 3, v, 'square', out)
      end = t0 + 0.38
    } else { // good news: ta-daa, a jump up and a held bright note
      tn(t0, 0.07, p, p, v, 'square', out); tn(t0 + 0.08, 0.07, p * 1.25, p * 1.25, v, 'square', out); tn(t0 + 0.16, 0.24, p * 1.5, p * 1.5, v, 'square', out); tn(t0 + 0.16, 0.24, p * 0.75, p * 0.75, v * 0.5, 'triangle', out)
      end = t0 + 0.42
    }
    AUD.radioBusy = Math.max(AUD.radioBusy, end + 0.04)
  } catch (_) { /* best effort */ }
}
/** The commander keys the handset: a short chirp before the squad answers. */
export function radioKey() {
  if (!ok() || !AUD.rbus) return
  const c = AUD.ctx!, now = c.currentTime, bus = AUD.rbus; if (AUD.radioBusy - now > 0.6) return
  try { const t0 = Math.max(now, AUD.radioBusy); tn(t0, 0.012, 2600, 2600, 0.12, 'square', bus); nz(t0 + 0.01, 0.07, 2400, 0.8, 0.12, 'bandpass', 1400, bus); tn(t0 + 0.09, 0.05, 1500, 1500, 0.06, 'square', bus); AUD.radioBusy = t0 + 0.32 } catch (_) { /* */ }
}

// ---------------- Music ----------------
export const MUS = { md: null as MusicDirector | null, level: 'hi' as 'hi' | 'lo' | 'off', want: null as string | null, playing: null as string | null, x: 0, combatUntil: 0, fadeTok: 0, fading: false }
const MUS_VOL = { hi: 0.7, lo: 0.35, off: 0 }
try { const v = localStorage.getItem('kao-music'); if (v === 'hi' || v === 'lo' || v === 'off') MUS.level = v } catch (_) { /* */ }
const musicOK = () => AUD.on && MUS.level !== 'off' && AUD.ctx && AUD.ctx.state !== 'closed'
export function musicSync() {
  try {
    if (!musicOK()) { if (MUS.md && MUS.playing) MUS.md.stop(); MUS.playing = null; if (MUS.want === 'stinger' || MUS.want === 'outro') MUS.want = null; return }
    if (!MUS.md) MUS.md = new MusicDirector(AUD.ctx!, AUD.ctx!.destination)
    if (!MUS.fading) MUS.md.setVolume(MUS_VOL[MUS.level])
    if (MUS.want && MUS.want !== 'stinger' && MUS.want !== 'outro' && MUS.playing !== MUS.want) { const s = themeOf(MUS.want); MUS.md.playTheme(s.hash, s.layers); MUS.x = 0; MUS.md.setIntensity(0); MUS.playing = MUS.want }
    else if (!MUS.want && MUS.playing) { MUS.md.stop(); MUS.playing = null }
  } catch (_) { MUS.playing = null }
}
/** The music's frequency tap for the Soundtrack visualizer (null before any music has played). */
export const musicAnalyser = (): AnalyserNode | null => MUS.md?.analyser ?? null
export function musicTheme(theme: string) { if (MUS.fadeTok) { MUS.fadeTok++; MUS.fading = false; try { MUS.md?.setVolume(MUS_VOL[MUS.level]) } catch (_) { /* */ } } MUS.want = theme; MUS.playing = MUS.playing === MUS.want ? null : MUS.playing; MUS.combatUntil = 0; musicSync() }
/** Leaves a closing outro ringing out: menus that open while it plays don't cut it off. */
export function musicStop() { if (MUS.playing === 'outro' || MUS.fading) return; MUS.want = null; musicSync() }
/** Title screen: a theme at full strength (every layer in). */
export function musicTitle(theme: string) { musicTheme(theme); try { MUS.md?.setIntensity(1); MUS.md?._retarget(true) } catch (_) { /* */ } }
/** Fade the playing music to silence over `secs`, then stop it (the title's Start). A new theme cancels the fade. */
export function musicFadeOut(secs: number) {
  const md = MUS.md; if (!md || !MUS.playing) return
  MUS.fading = true; const tok = ++MUS.fadeTok, c = AUD.ctx!, g = md.out.gain
  try { g.cancelScheduledValues(c.currentTime); g.setValueAtTime(g.value, c.currentTime); g.linearRampToValueAtTime(0, c.currentTime + secs) } catch (_) { /* */ }
  setTimeout(() => { if (tok !== MUS.fadeTok) return; MUS.fading = false; MUS.want = null; musicSync(); try { md.setVolume(MUS_VOL[MUS.level]) } catch (_) { /* */ } }, secs * 1000 + 60)
}
/** End the playing theme with its own outro: finish the bar, jump to bar `from`, stop at bar `to` (0-based). */
export function musicOutro(from: number, to: number) { if (!MUS.md || !MUS.playing || MUS.playing === 'stinger') return; try { MUS.md.playOutro(from, to); MUS.want = MUS.playing = 'outro' } catch (_) { /* */ } }
export function musicSting(win: boolean) { if (!MUS.md || !MUS.playing) return; try { MUS.md.playStinger(STINGS[win ? 'victory' : 'defeat'].hash); MUS.want = MUS.playing = 'stinger' } catch (_) { /* */ } }
/** The defeat tune on its own, with no song before it (a lost battle's film watched in the Theater). */
export function musicDefeat() { musicTheme(''); MUS.want = null; if (!musicOK()) return; try { if (!MUS.md) MUS.md = new MusicDirector(AUD.ctx!, AUD.ctx!.destination); MUS.md.setVolume(MUS_VOL[MUS.level]); MUS.md.playStinger(STINGS.defeat.hash); MUS.want = MUS.playing = 'stinger' } catch (_) { /* */ } }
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
