// =====================================================================
// COBALT & CRIMSON: every sound effect recipe. Nothing is a recording: each
// sound is built from a few layers of synthesized noise and tones.
//
// Tune these in the sound lab (/sfx/) and press Send to game.
// Times are in seconds, pitches in Hz.
//
// Layer kinds:
//   noise: a hiss through a filter. freq: filter pitch (+ up to `jitter` at
//          random). q: how narrow. sweep: filter slides to this pitch.
//   tone:  a pitch that slides from f0 (+ up to `jitter`) to f1, then fades.
//   hum:   a held motor note that swells in over `attack`, slides from f0 to
//          f1 over `slide` s, and fades out by `dur`. lowpass: muffles it.
// at: delay before the layer starts. vol: loudness. blast: the layer
// stretches with the size of the explosion.
// A name ending in Foe is the enemy's own version of that sound; without one both sides share it.
// Per sound: volume scales every layer, gap is the shortest time between
// two of them (stops a hundred rifles from deafening you), repeat/every
// plays the whole sound several times.
// =====================================================================

export type Filter = 'bandpass' | 'lowpass' | 'highpass'
export type Wave = 'sine' | 'square' | 'sawtooth' | 'triangle'
export interface NoiseLayer { k: 'noise'; at?: number; dur: number; freq: number; jitter?: number; q: number; vol: number; filter: Filter; sweep?: number; blast?: boolean }
export interface ToneLayer { k: 'tone'; at?: number; dur: number; f0: number; jitter?: number; f1: number; vol: number; wave: Wave; blast?: boolean }
export interface HumLayer { k: 'hum'; at?: number; dur: number; f0: number; f1: number; slide: number; glide: 'linear' | 'exp'; wave: Wave; attack: number; vol: number; lowpass?: number }
export type Layer = NoiseLayer | ToneLayer | HumLayer
export interface Sound { name: string; when: string; volume: number; gap?: number; repeat?: number; every?: number; layers: Layer[] }

export const SOUNDS: Record<string, Sound> = {
  rifle: { name: 'Pulse rifle', when: 'A Trooper fires', volume: 1, gap: 0.045, layers: [
    { k: 'tone', dur: 0.11, f0: 1900, jitter: 350, f1: 320, vol: 0.13, wave: 'sawtooth' },
    { k: 'tone', dur: 0.07, f0: 3600, f1: 900, vol: 0.05, wave: 'sine' },
    { k: 'noise', dur: 0.05, freq: 2600, q: 0.8, vol: 0.12, filter: 'bandpass' },
  ] },
  rifleFoe: { name: 'Machine line gun', when: 'A Regular fires', volume: 0.6, gap: 0.045, layers: [
    { k: 'tone', dur: 0.09, f0: 520, jitter: 60, f1: 130, vol: 0.16, wave: 'square' },
    { k: 'noise', dur: 0.07, freq: 900, q: 1, vol: 0.2, filter: 'bandpass' },
  ] },
  mg: { name: 'Repeater round', when: 'Each round of a Repeater burst', volume: 0.75, gap: 0.045, layers: [
    { k: 'tone', dur: 0.07, f0: 1300, jitter: 120, f1: 480, vol: 0.13, wave: 'sawtooth' },
    { k: 'noise', dur: 0.04, freq: 2000, q: 1, vol: 0.12, filter: 'bandpass' },
  ] },
  mgFoe: { name: 'Suppressor round', when: 'Each round of a Suppressor burst', volume: 0.45, gap: 0.045, layers: [
    { k: 'tone', dur: 0.06, f0: 300, jitter: 25, f1: 110, vol: 0.18, wave: 'square' },
    { k: 'noise', dur: 0.05, freq: 650, q: 1.1, vol: 0.24, filter: 'bandpass' },
  ] },
  cannon: { name: 'Hover tank cannon', when: 'The Hover tank or Scout tank fires', volume: 1, layers: [
    { k: 'tone', dur: 0.38, f0: 1400, f1: 55, vol: 0.24, wave: 'sawtooth' },
    { k: 'tone', dur: 0.36, f0: 170, f1: 38, vol: 0.5, wave: 'sine' },
    { k: 'noise', dur: 0.3, freq: 1800, q: 0.7, vol: 0.35, filter: 'lowpass', sweep: 120 },
  ] },
  cannonFoe: { name: 'Juggernaut cannon', when: 'A Juggernaut fires', volume: 0.8, layers: [
    { k: 'tone', dur: 0.5, f0: 90, f1: 26, vol: 0.7, wave: 'sine' },
    { k: 'noise', dur: 0.5, freq: 520, q: 0.8, vol: 0.65, filter: 'lowpass', sweep: 60 },
    { k: 'tone', at: 0.02, dur: 0.3, f0: 240, f1: 60, vol: 0.12, wave: 'square' },
  ] },
  rocket: { name: 'Guided launch', when: 'A Launcher or Lancer fires', volume: 1, layers: [
    { k: 'noise', dur: 0.75, freq: 700, q: 0.7, vol: 0.32, filter: 'bandpass', sweep: 3400 },
    { k: 'tone', dur: 0.55, f0: 260, f1: 1250, vol: 0.05, wave: 'triangle' },
    { k: 'tone', dur: 0.09, f0: 200, f1: 70, vol: 0.22, wave: 'sine' },
  ] },
  boom: { name: 'Explosion', when: 'Rockets, shells, beams, charges; bigger blasts last longer', volume: 1, gap: 0.04, layers: [
    { k: 'noise', dur: 1.0, freq: 1700, q: 0.6, vol: 0.8, filter: 'lowpass', sweep: 50, blast: true },
    { k: 'tone', dur: 0.65, f0: 120, f1: 26, vol: 0.75, wave: 'sine', blast: true },
    { k: 'tone', dur: 0.35, f0: 880, f1: 70, vol: 0.09, wave: 'sawtooth', blast: true },
  ] },
  pickup: { name: 'Crate picked up', when: 'A squad takes a crate the enemy left behind', volume: 1, layers: [
    { k: 'noise', dur: 0.08, freq: 900, q: 0.8, vol: 0.2, filter: 'bandpass' },
    { k: 'tone', at: 0.05, dur: 0.12, f0: 520, f1: 540, vol: 0.09, wave: 'triangle' },
    { k: 'tone', at: 0.15, dur: 0.2, f0: 780, f1: 800, vol: 0.09, wave: 'triangle' },
  ] },
  spark: { name: 'Shield ping', when: 'A shot bounces off armor', volume: 1, gap: 0.06, layers: [
    { k: 'tone', dur: 0.14, f0: 2300, jitter: 500, f1: 3300, vol: 0.05, wave: 'sine' },
    { k: 'tone', at: 0.01, dur: 0.09, f0: 4600, f1: 3000, vol: 0.03, wave: 'triangle' },
  ] },
  flame: { name: 'Arc trooper', when: 'An Arc trooper throws a shock', volume: 1, gap: 0.2, layers: [
    { k: 'noise', dur: 0.05, freq: 3200, jitter: 900, q: 1.1, vol: 0.3, filter: 'bandpass' },
    { k: 'noise', at: 0.08, dur: 0.04, freq: 4100, jitter: 1200, q: 1.4, vol: 0.24, filter: 'bandpass' },
    { k: 'noise', at: 0.15, dur: 0.09, freq: 2600, jitter: 900, q: 1, vol: 0.26, filter: 'bandpass' },
    { k: 'tone', dur: 0.28, f0: 120, f1: 132, vol: 0.07, wave: 'sawtooth' },
    { k: 'tone', at: 0.02, dur: 0.07, f0: 3200, f1: 640, vol: 0.035, wave: 'sawtooth' },
  ] },
  flameFoe: { name: 'Shocker', when: 'A Shocker throws a shock', volume: 0.6, gap: 0.2, layers: [
    { k: 'noise', dur: 0.05, freq: 2200, jitter: 900, q: 1.1, vol: 0.3, filter: 'bandpass' },
    { k: 'noise', at: 0.08, dur: 0.04, freq: 3100, jitter: 1200, q: 1.4, vol: 0.24, filter: 'bandpass' },
    { k: 'noise', at: 0.15, dur: 0.09, freq: 1600, jitter: 900, q: 1, vol: 0.26, filter: 'bandpass' },
    { k: 'tone', dur: 0.28, f0: 72, f1: 84, vol: 0.07, wave: 'square' },
    { k: 'tone', at: 0.02, dur: 0.07, f0: 2200, f1: 440, vol: 0.035, wave: 'sawtooth' },
  ] },
  grenade: { name: 'Charge armed', when: 'A Trooper lobs a charge at armor', volume: 1, layers: [
    { k: 'tone', dur: 0.05, f0: 1200, f1: 1200, vol: 0.05, wave: 'square' },
    { k: 'tone', at: 0.08, dur: 0.06, f0: 1800, f1: 1800, vol: 0.05, wave: 'square' },
  ] },
  whistle: { name: 'Incoming', when: 'A shell is about to land', volume: 1, layers: [
    { k: 'tone', dur: 1.05, f0: 2600, f1: 300, vol: 0.045, wave: 'triangle' },
    { k: 'tone', dur: 1.05, f0: 2630, f1: 290, vol: 0.03, wave: 'sine' },
  ] },
  engine: { name: 'Hover engine', when: 'A tank rolls in', volume: 1.4, layers: [
    { k: 'hum', dur: 1.8, f0: 90, f1: 180, slide: 1.3, glide: 'linear', wave: 'sawtooth', attack: 0.35, vol: 0.12, lowpass: 520 },
    { k: 'hum', dur: 1.8, f0: 183, f1: 362, slide: 1.3, glide: 'linear', wave: 'triangle', attack: 0.35, vol: 0.05, lowpass: 900 },
  ] },
  podFall: { name: 'Drop pod', when: 'Supply pod, drop troops, sentry turret: falls, then slams down', volume: 1, layers: [
    { k: 'noise', dur: 1.7, freq: 3400, q: 0.8, vol: 0.12, filter: 'bandpass', sweep: 500 },
    { k: 'hum', dur: 1.7, f0: 620, f1: 90, slide: 1.65, glide: 'exp', wave: 'sawtooth', attack: 0.9, vol: 0.12, lowpass: 1500 },
    { k: 'tone', at: 1.7, dur: 0.7, f0: 95, f1: 24, vol: 0.75, wave: 'sine' },
    { k: 'noise', at: 1.7, dur: 0.6, freq: 900, q: 0.6, vol: 0.55, filter: 'lowpass', sweep: 60 },
    { k: 'noise', at: 2.0, dur: 0.5, freq: 4200, q: 1, vol: 0.06, filter: 'highpass' },
  ] },
  charge: { name: 'Power charging', when: 'Orbital strike, beam sweep and EMP are called', volume: 1, layers: [
    { k: 'hum', dur: 1, f0: 110, f1: 880, slide: 0.95, glide: 'exp', wave: 'sawtooth', attack: 0.7, vol: 0.09, lowpass: 1800 },
    { k: 'tone', dur: 0.08, f0: 1500, f1: 1500, vol: 0.05, wave: 'square' },
    { k: 'tone', at: 0.3, dur: 0.08, f0: 1500, f1: 1500, vol: 0.05, wave: 'square' },
    { k: 'tone', at: 0.6, dur: 0.08, f0: 2000, f1: 2000, vol: 0.05, wave: 'square' },
  ] },
  strike: { name: 'Orbital beam', when: 'One beam of an orbital strike lands', volume: 1, gap: 0.08, layers: [
    { k: 'tone', dur: 0.4, f0: 2600, jitter: 300, f1: 140, vol: 0.14, wave: 'sawtooth' },
    { k: 'tone', dur: 0.3, f0: 5200, f1: 1200, vol: 0.05, wave: 'sine' },
  ] },
  beam: { name: 'Beam sweep', when: 'The sweeping beam burns along its line', volume: 1, layers: [
    { k: 'hum', dur: 2.4, f0: 170, f1: 120, slide: 2.2, glide: 'linear', wave: 'sawtooth', attack: 0.08, vol: 0.26, lowpass: 1400 },
    { k: 'hum', dur: 2.4, f0: 684, f1: 470, slide: 2.2, glide: 'linear', wave: 'square', attack: 0.08, vol: 0.06, lowpass: 2400 },
    { k: 'noise', dur: 2.4, freq: 700, q: 0.5, vol: 0.3, filter: 'lowpass', sweep: 1500 },
    { k: 'tone', dur: 0.6, f0: 110, f1: 28, vol: 0.6, wave: 'sine' },
  ] },
  emp: { name: 'EMP pulse', when: 'An EMP goes off', volume: 1, layers: [
    { k: 'tone', dur: 0.9, f0: 160, f1: 24, vol: 0.7, wave: 'sine' },
    { k: 'tone', dur: 0.7, f0: 3200, f1: 60, vol: 0.13, wave: 'sawtooth' },
    { k: 'noise', at: 0.05, dur: 0.12, freq: 5200, jitter: 1500, q: 2, vol: 0.14, filter: 'bandpass' },
    { k: 'noise', at: 0.24, dur: 0.1, freq: 4600, jitter: 1500, q: 2, vol: 0.11, filter: 'bandpass' },
    { k: 'noise', at: 0.45, dur: 0.1, freq: 5000, jitter: 1500, q: 2, vol: 0.08, filter: 'bandpass' },
  ] },
  minigun: { name: 'Sentry turret', when: 'A sentry turret fires', volume: 1, gap: 0.03, layers: [
    { k: 'tone', dur: 0.05, f0: 1700, jitter: 200, f1: 700, vol: 0.09, wave: 'sawtooth' },
    { k: 'noise', dur: 0.04, freq: 2400, q: 1.2, vol: 0.1, filter: 'bandpass' },
  ] },
  flare: { name: 'Distress beacon', when: 'A squad calls for support', volume: 1, layers: [
    { k: 'tone', dur: 0.14, f0: 1320, f1: 1320, vol: 0.09, wave: 'square' },
    { k: 'tone', at: 0.17, dur: 0.14, f0: 880, f1: 880, vol: 0.09, wave: 'square' },
    { k: 'tone', at: 0.34, dur: 0.14, f0: 1320, f1: 1320, vol: 0.09, wave: 'square' },
  ] },
  shieldUp: { name: 'Shield dome', when: 'A shield dome is called', volume: 1, layers: [
    { k: 'hum', dur: 1.6, f0: 90, f1: 270, slide: 0.6, glide: 'exp', wave: 'triangle', attack: 0.3, vol: 0.28, lowpass: 900 },
    { k: 'tone', at: 0.15, dur: 0.9, f0: 520, f1: 1560, vol: 0.07, wave: 'sine' },
    { k: 'tone', at: 0.6, dur: 0.8, f0: 1560, f1: 1540, vol: 0.05, wave: 'sine' },
  ] },
  shield: { name: 'Shield hit', when: 'A shot stops on a shield dome', volume: 1, gap: 0.09, layers: [
    { k: 'tone', dur: 0.2, f0: 1100, jitter: 300, f1: 640, vol: 0.07, wave: 'sine' },
    { k: 'tone', dur: 0.12, f0: 2200, jitter: 400, f1: 1500, vol: 0.03, wave: 'triangle' },
  ] },
  drone: { name: 'Scan sweep', when: 'An orbital scan opens', volume: 1, layers: [
    { k: 'tone', dur: 0.9, f0: 900, f1: 1800, vol: 0.06, wave: 'sine' },
    { k: 'tone', at: 0.75, dur: 0.9, f0: 900, f1: 1800, vol: 0.045, wave: 'sine' },
    { k: 'tone', at: 1.5, dur: 0.9, f0: 900, f1: 1800, vol: 0.03, wave: 'sine' },
  ] },
  sizzle: { name: 'Trooper down', when: 'A trooper melts', volume: 1, layers: [
    { k: 'tone', dur: 0.35, f0: 900, f1: 160, vol: 0.04, wave: 'triangle' },
    { k: 'noise', dur: 0.6, freq: 4200, q: 1.3, vol: 0.045, filter: 'bandpass', sweep: 1800 },
  ] },
  sizzleFoe: { name: 'Machine shuts down', when: 'A machine is destroyed', volume: 0.4, layers: [
    { k: 'tone', dur: 0.55, f0: 420, f1: 45, vol: 0.08, wave: 'square' },
    { k: 'noise', dur: 0.12, freq: 3000, jitter: 900, q: 1.5, vol: 0.09, filter: 'bandpass' },
    { k: 'noise', at: 0.16, dur: 0.1, freq: 3600, jitter: 900, q: 1.5, vol: 0.06, filter: 'bandpass' },
  ] },
}

/** The walkie-talkie: every radio line goes through this band and crunch. */
export const RADIO = {
  volume: 0.15,          // radio chatter loudness
  low: 300,             // cuts everything below this pitch
  high: 4200,           // and above this one: the narrow, tinny band of an old field set
  ring: 2.5,            // how much the top of the band rings
  crunch: 4,          // distortion
  syllable: 0.16,      // seconds per garbled syllable: bigger = slower speech
  urgent: 0.13,        // ...when the line ends in "!"
  perWord: 1,         // garbled syllables for each written word
  fewest: 2,            // even "Roger." gets this many syllables
  most: 6,             // and no line gets more than this many
  longest: 1,         // seconds of talking at most per line: slower speech says fewer syllables to fit
  pauseChance: 0.4,     // chance a syllable is followed by a little pause
  pause: 1.45,          // a pause stretches that syllable this many times
  urgentPitch: 1.18,    // urgent voices go up
  // voice pitch for each speaker, in Hz
  voices: { HQ: 92, Trooper: 124, Para: 138, Gunship: 100, Repeater: 104, Launcher: 118, Hover: 84, Scout: 90, Arc: 96 } as Record<string, number>,
  otherVoice: 120,      // anyone not listed
  chatVolume: 0.55,     // squad chatter is quieter than Command and the red lines that need you
  alarm: 1250,          // pitch of the two-tone alarm before a red line (a squad request, armor, an objective slipping)
  alarmVolume: 0.14,
  // A short sound before each kind of line, so you hear what it is about before it is said.
  // pitch = its main note in Hz, volume = how loud (0 = off). A red line opens with the alarm above.
  tags: {
    order:   { pitch: 1050, volume: 0.10 },  // your order taken: a quick rising "roger" chirp
    contact: { pitch: 1900, volume: 0.16 },  // contact, under fire: a crackle of gunfire behind the call
    loss:    { pitch: 330,  volume: 0.14 },  // man down, squad lost: a low thud and a falling tone
    arrive:  { pitch: 523,  volume: 0.09 },  // help arriving (reinforcements, air drop, gunship): a bugle call
    good:    { pitch: 659,  volume: 0.09 },  // good news (taken, destroyed, cleared): a little fanfare
  } as Record<'order' | 'contact' | 'loss' | 'arrive' | 'good', { pitch: number; volume: number }>,
}

/** Loudness of all sound effects together. */
export const MASTER = { volume: 0.55 }
