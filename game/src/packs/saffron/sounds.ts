// SAFFRON & VIOLET: every sound effect recipe: steel, bowstrings, hooves and falling stone, all synthesized, nothing recorded.
// What each number means: src/data/sounds.ts. A name ending in Foe is the enemy's own version; without one both sides share it.
import { MASTER as ARMY_MASTER, RADIO as ARMY_RADIO, SOUNDS as ARMY, type Sound } from '../../data/sounds'
export type { Filter, HumLayer, Layer, NoiseLayer, Sound, ToneLayer, Wave } from '../../data/sounds'

export const SOUNDS: Record<string, Sound> = {
  ...ARMY,
  clash: { name: 'Blow lands', when: 'A sword, pike or lance hits its man', volume: 1, gap: 0.07, layers: [
    { k: 'tone', dur: 0.16, f0: 2100, jitter: 900, f1: 1900, vol: 0.075, wave: 'triangle' },
    { k: 'tone', dur: 0.1, f0: 3700, jitter: 1100, f1: 3300, vol: 0.045, wave: 'square' },
    { k: 'noise', dur: 0.05, freq: 4200, jitter: 900, q: 1.4, vol: 0.24, filter: 'bandpass' },
    { k: 'tone', at: 0.01, dur: 0.07, f0: 190, f1: 80, vol: 0.2, wave: 'sine' },
  ] },
  parry: { name: 'Steel on steel', when: 'A blow is turned aside', volume: 0.8, gap: 0.08, layers: [
    { k: 'tone', dur: 0.26, f0: 2600, jitter: 700, f1: 2560, vol: 0.05, wave: 'triangle' },
    { k: 'tone', at: 0.005, dur: 0.2, f0: 4100, jitter: 600, f1: 4050, vol: 0.028, wave: 'sine' },
    { k: 'noise', dur: 0.03, freq: 5200, q: 1.2, vol: 0.14, filter: 'bandpass' },
  ] },
  charge: { name: 'Lance strikes home', when: 'A knight hits at full gallop', volume: 1, gap: 0.12, layers: [
    { k: 'tone', dur: 0.22, f0: 170, f1: 45, vol: 0.55, wave: 'sine' },
    { k: 'noise', dur: 0.12, freq: 1300, jitter: 300, q: 0.8, vol: 0.5, filter: 'bandpass', sweep: 500 },
    { k: 'noise', at: 0.03, dur: 0.1, freq: 3000, q: 1, vol: 0.2, filter: 'bandpass' },
    { k: 'tone', at: 0.02, dur: 0.25, f0: 1700, jitter: 300, f1: 1500, vol: 0.05, wave: 'triangle' },
  ] },
  bow: { name: 'Bowstring', when: 'An archer looses', volume: 1, gap: 0.05, layers: [
    { k: 'tone', dur: 0.09, f0: 330, jitter: 60, f1: 150, vol: 0.16, wave: 'triangle' },
    { k: 'noise', at: 0.02, dur: 0.22, freq: 2600, jitter: 500, q: 1.6, vol: 0.1, filter: 'bandpass', sweep: 1200 },
  ] },
  bowFoe: { name: 'Enemy bowstring', when: 'An enemy archer looses', volume: 0.7, gap: 0.05, layers: [
    { k: 'tone', dur: 0.1, f0: 240, jitter: 40, f1: 110, vol: 0.16, wave: 'triangle' },
    { k: 'noise', at: 0.02, dur: 0.24, freq: 2000, jitter: 400, q: 1.6, vol: 0.1, filter: 'bandpass', sweep: 900 },
  ] },
  thud: { name: 'Arrow in the ground', when: 'An arrow misses', volume: 0.6, gap: 0.05, layers: [
    { k: 'noise', dur: 0.04, freq: 700, jitter: 300, q: 0.9, vol: 0.2, filter: 'bandpass' },
    { k: 'tone', dur: 0.05, f0: 210, f1: 110, vol: 0.09, wave: 'sine' },
  ] },
  ram: { name: 'Ram on the gate', when: 'A battering ram or a stone hits a wall', volume: 1, gap: 0.1, layers: [
    { k: 'tone', dur: 0.34, f0: 120, f1: 42, vol: 0.7, wave: 'sine' },
    { k: 'tone', dur: 0.12, f0: 310, jitter: 40, f1: 170, vol: 0.18, wave: 'triangle' },
    { k: 'noise', dur: 0.11, freq: 900, jitter: 200, q: 0.9, vol: 0.5, filter: 'bandpass', sweep: 300 },
  ] },
  hack: { name: 'Blade on wood', when: 'A sword hacks at a gate', volume: 0.7, gap: 0.09, layers: [
    { k: 'tone', dur: 0.07, f0: 420, jitter: 120, f1: 230, vol: 0.14, wave: 'triangle' },
    { k: 'noise', dur: 0.05, freq: 1500, jitter: 400, q: 1, vol: 0.22, filter: 'bandpass' },
  ] },
  crash: { name: 'Wall comes down', when: 'A stretch of wall or a gate falls', volume: 1, layers: [
    { k: 'tone', dur: 0.7, f0: 95, f1: 28, vol: 0.8, wave: 'sine' },
    { k: 'noise', dur: 0.5, freq: 900, q: 0.6, vol: 0.6, filter: 'lowpass', sweep: 120 },
    { k: 'noise', at: 0.08, dur: 0.09, freq: 1700, q: 1.2, vol: 0.4, filter: 'bandpass' },
    { k: 'noise', at: 0.21, dur: 0.08, freq: 1300, q: 1.2, vol: 0.35, filter: 'bandpass' },
    { k: 'noise', at: 0.36, dur: 0.1, freq: 1000, q: 1.2, vol: 0.28, filter: 'bandpass' },
  ] },
  throw: { name: 'Catapult lets go', when: 'A catapult throws a stone', volume: 1, layers: [
    { k: 'tone', dur: 0.12, f0: 210, f1: 80, vol: 0.4, wave: 'triangle' },
    { k: 'noise', dur: 0.08, freq: 1100, q: 1, vol: 0.35, filter: 'bandpass' },
    { k: 'noise', at: 0.05, dur: 0.45, freq: 500, q: 1.1, vol: 0.14, filter: 'bandpass', sweep: 1500 },
  ] },
  volley: { name: 'Arrow storm', when: 'An arrow storm is called', volume: 1, repeat: 9, every: 0.09, layers: [
    { k: 'tone', dur: 0.08, f0: 300, jitter: 90, f1: 140, vol: 0.12, wave: 'triangle' },
    { k: 'noise', at: 0.03, dur: 0.6, freq: 1700, jitter: 900, q: 1.2, vol: 0.09, filter: 'bandpass', sweep: 3600 },
  ] },
  trebuchet: { name: 'Trebuchet', when: 'Stones or burning pitch are thrown', volume: 1, layers: [
    { k: 'hum', dur: 0.7, f0: 70, f1: 130, slide: 0.6, glide: 'exp', wave: 'sawtooth', attack: 0.15, vol: 0.13, lowpass: 420 },
    { k: 'noise', at: 0.6, dur: 0.14, freq: 420, q: 0.8, vol: 0.55, filter: 'lowpass' },
    { k: 'tone', at: 0.6, dur: 0.25, f0: 130, f1: 48, vol: 0.45, wave: 'sine' },
    { k: 'noise', at: 0.7, dur: 1.2, freq: 500, q: 0.9, vol: 0.14, filter: 'bandpass', sweep: 1500 },
  ] },
  cart: { name: 'Wagon wheels', when: 'The supply wagon sets off', volume: 1, repeat: 7, every: 0.24, layers: [
    { k: 'noise', dur: 0.07, freq: 520, jitter: 160, q: 1.1, vol: 0.26, filter: 'bandpass' },
    { k: 'tone', at: 0.1, dur: 0.12, f0: 640, jitter: 120, f1: 760, vol: 0.025, wave: 'triangle' },
    { k: 'tone', dur: 0.06, f0: 140, f1: 70, vol: 0.14, wave: 'sine' },
  ] },
  whoosh: { name: 'Straw and pitch catch', when: 'Smoke is lit, or burning pitch lands', volume: 0.8, layers: ARMY.whoosh.layers },
  splash: { name: 'Into the moat', when: 'Something heavy lands in deep water (films)', volume: 1, layers: [
    { k: 'tone', dur: 0.28, f0: 150, f1: 44, vol: 0.5, wave: 'sine' },
    { k: 'noise', at: 0.02, dur: 0.75, freq: 1500, jitter: 300, q: 0.6, vol: 0.34, filter: 'bandpass', sweep: 420 },
    { k: 'noise', at: 0.35, dur: 0.6, freq: 3200, jitter: 600, q: 0.8, vol: 0.09, filter: 'bandpass', sweep: 1400 },
  ] },
  potfire: { name: 'Fire-pot breaks', when: 'A fire-pot comes down', volume: 0.8, gap: 0.12, layers: [
    { k: 'noise', dur: 0.05, freq: 3400, jitter: 700, q: 2.2, vol: 0.22, filter: 'bandpass' },
    { k: 'noise', at: 0.03, dur: 0.55, freq: 900, jitter: 200, q: 0.7, vol: 0.2, filter: 'lowpass', sweep: 260 },
  ] },
  boom: { name: 'Stone lands', when: 'A trebuchet stone or a pot of pitch comes down', volume: 1, gap: 0.05, layers: [
    { k: 'tone', dur: 0.5, f0: 105, f1: 30, vol: 0.8, wave: 'sine', blast: true },
    { k: 'noise', dur: 0.35, freq: 700, q: 0.6, vol: 0.75, filter: 'lowpass', sweep: 90, blast: true },
    { k: 'noise', at: 0.1, dur: 0.7, freq: 1500, q: 0.7, vol: 0.12, filter: 'bandpass', sweep: 600 },
  ] },
  engine: { name: 'Hooves', when: 'Knights ride in', volume: 1, repeat: 6, every: 0.32, layers: [
    { k: 'tone', dur: 0.05, f0: 190, f1: 80, vol: 0.22, wave: 'sine' },
    { k: 'tone', at: 0.09, dur: 0.05, f0: 160, f1: 70, vol: 0.18, wave: 'sine' },
    { k: 'tone', at: 0.18, dur: 0.06, f0: 210, f1: 75, vol: 0.24, wave: 'sine' },
    { k: 'noise', at: 0.18, dur: 0.05, freq: 600, q: 0.8, vol: 0.1, filter: 'bandpass' },
  ] },
  sizzle: { name: 'A man falls', when: 'A soldier goes down', volume: 1, gap: 0.05, layers: [
    { k: 'noise', dur: 0.12, freq: 900, jitter: 300, q: 0.8, vol: 0.12, filter: 'bandpass', sweep: 300 },
    { k: 'tone', at: 0.03, dur: 0.1, f0: 1500, jitter: 500, f1: 900, vol: 0.03, wave: 'triangle' },
  ] },
  flare: { name: 'Call for help', when: 'A squad asks for support (a short horn call)', volume: 1, layers: [
    { k: 'hum', dur: 0.28, f0: 294, f1: 294, slide: 0.1, glide: 'linear', wave: 'sawtooth', attack: 0.04, vol: 0.1, lowpass: 900 },
    { k: 'hum', at: 0.26, dur: 0.6, f0: 440, f1: 440, slide: 0.1, glide: 'linear', wave: 'sawtooth', attack: 0.05, vol: 0.12, lowpass: 1100 },
  ] },
}

/** Voices across a field, not over a wireless: a wide band, hardly any crunch. */
export const RADIO: typeof ARMY_RADIO = {
  ...ARMY_RADIO,
  low: 160, high: 3400, ring: 0.8, crunch: 1.5, volume: 0.13,
  voices: { HQ: 88, 'Men-at-arms': 118, Archers: 132, Pikemen: 108, Knights: 98 },
  alarm: 440,
}

export const MASTER = { ...ARMY_MASTER }
