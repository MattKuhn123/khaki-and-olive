// =====================================================================
// KHAKI & OLIVE: every sound effect recipe. Nothing is a recording: each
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
// A name ending in Foe (rifleFoe) is the enemy's own version of that sound; without one both sides share it.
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
  rifle: { name: 'Rifle shot', when: 'Every rifle round', volume: 1, gap: 0.045, layers: [
    { k: 'noise', dur: 0.09, freq: 1700, jitter: 700, q: 0.9, vol: 0.32, filter: 'bandpass' },
    { k: 'tone', dur: 0.05, f0: 700, f1: 200, vol: 0.05, wave: 'square' },
  ] },
  mg: { name: 'Machine gun round', when: 'Each round of a burst', volume: 1, gap: 0.045, layers: [
    { k: 'noise', dur: 0.06, freq: 1100, jitter: 300, q: 1, vol: 0.28, filter: 'bandpass' },
  ] },
  cannon: { name: 'Tank cannon', when: 'A tank fires', volume: 1, layers: [
    { k: 'noise', dur: 0.4, freq: 700, q: 0.7, vol: 0.6, filter: 'lowpass', sweep: 80 },
    { k: 'tone', dur: 0.32, f0: 120, f1: 40, vol: 0.5, wave: 'sine' },
  ] },
  rocket: { name: 'Bazooka launch', when: 'A bazooka fires', volume: 1, layers: [
    { k: 'noise', dur: 0.7, freq: 900, q: 0.6, vol: 0.35, filter: 'bandpass', sweep: 2600 },
    { k: 'tone', dur: 0.08, f0: 220, f1: 90, vol: 0.2, wave: 'sine' },
  ] },
  boom: { name: 'Explosion', when: 'Rockets, shells, bombs, grenades; bigger blasts last longer', volume: 1, gap: 0.04, layers: [
    { k: 'noise', dur: 1.1, freq: 1500, q: 0.5, vol: 0.9, filter: 'lowpass', sweep: 55, blast: true },
    { k: 'tone', dur: 0.6, f0: 95, f1: 28, vol: 0.75, wave: 'sine', blast: true },
  ] },
  pickup: { name: 'Crate picked up', when: 'A squad takes a crate the enemy left behind', volume: 1, layers: [
    { k: 'noise', dur: 0.08, freq: 900, q: 0.8, vol: 0.2, filter: 'bandpass' },
    { k: 'tone', at: 0.05, dur: 0.12, f0: 520, f1: 540, vol: 0.09, wave: 'triangle' },
    { k: 'tone', at: 0.15, dur: 0.2, f0: 780, f1: 800, vol: 0.09, wave: 'triangle' },
  ] },
  spark: { name: 'Ricochet', when: 'A bullet bounces off a tank', volume: 1, gap: 0.06, layers: [
    { k: 'tone', dur: 0.08, f0: 3200, jitter: 800, f1: 2400, vol: 0.06, wave: 'triangle' },
    { k: 'tone', at: 0.01, dur: 0.12, f0: 5200, f1: 4300, vol: 0.03, wave: 'sine' },
  ] },
  flame: { name: 'Flamethrower', when: 'A flamer sprays', volume: 1, gap: 0.2, layers: [
    { k: 'noise', dur: 0.35, freq: 500, q: 0.5, vol: 0.25, filter: 'lowpass', sweep: 1400 },
    { k: 'noise', dur: 0.3, freq: 2400, q: 0.8, vol: 0.05, filter: 'bandpass', sweep: 1200 },
  ] },
  grenade: { name: 'Grenade pin', when: 'A rifleman lobs a grenade at a tank', volume: 1, layers: [
    { k: 'tone', dur: 0.05, f0: 900, f1: 600, vol: 0.05, wave: 'square' },
  ] },
  whistle: { name: 'Shell whistle', when: 'A shell is about to land', volume: 1, layers: [
    { k: 'tone', dur: 1.05, f0: 1800, f1: 450, vol: 0.04, wave: 'sine' },
  ] },
  engine: { name: 'Tank engine', when: 'A tank rolls in', volume: 1, layers: [
    { k: 'hum', dur: 1.6, f0: 55, f1: 75, slide: 1.2, glide: 'linear', wave: 'sawtooth', attack: 0.3, vol: 0.18, lowpass: 300 },
  ] },
  plane: { name: 'Plane flyover', when: 'Airstrike, napalm, paratroopers, supply drop', volume: 1, layers: [
    { k: 'hum', dur: 1.9, f0: 170, f1: 80, slide: 1.7, glide: 'exp', wave: 'sawtooth', attack: 0.5, vol: 0.22, lowpass: 650 },
  ] },
  rotor: { name: 'Helicopter rotors', when: 'Gunships are called', volume: 1, repeat: 12, every: 0.13, layers: [
    { k: 'noise', dur: 0.09, freq: 260, q: 0.8, vol: 0.3, filter: 'lowpass', sweep: 120 },
    { k: 'tone', dur: 0.07, f0: 70, f1: 45, vol: 0.18, wave: 'sine' },
  ] },
  minigun: { name: 'Minigun', when: 'A gunship fires (a fast buzzing rip)', volume: 1, gap: 0.03, layers: [
    { k: 'noise', dur: 0.05, freq: 1400, jitter: 200, q: 1.2, vol: 0.2, filter: 'bandpass' },
    { k: 'tone', dur: 0.04, f0: 180, f1: 120, vol: 0.06, wave: 'sawtooth' },
  ] },
  whoosh: { name: 'Napalm whoosh', when: 'Napalm catches', volume: 1, layers: [
    { k: 'noise', dur: 1.0, freq: 400, q: 0.6, vol: 0.5, filter: 'lowpass', sweep: 1600 },
    { k: 'noise', at: 0.05, dur: 1.4, freq: 2500, q: 0.8, vol: 0.12, filter: 'bandpass', sweep: 900 },
  ] },
  flare: { name: 'Call for support', when: 'A squad asks for support', volume: 1, layers: [
    { k: 'tone', dur: 0.08, f0: 520, f1: 180, vol: 0.18, wave: 'sine' },
    { k: 'noise', at: 0.03, dur: 0.5, freq: 900, q: 0.7, vol: 0.12, filter: 'bandpass', sweep: 3200 },
    { k: 'noise', at: 0.4, dur: 1.6, freq: 2600, q: 1.2, vol: 0.05, filter: 'bandpass', sweep: 2200 },
  ] },
  pop: { name: 'Smoke canisters', when: 'Smoke is called', volume: 1, repeat: 4, every: 0.18, layers: [
    { k: 'tone', dur: 0.06, f0: 300, f1: 120, vol: 0.2, wave: 'sine' },
    { k: 'noise', at: 0.02, dur: 0.8, freq: 1800, q: 0.5, vol: 0.06, filter: 'bandpass', sweep: 600 },
  ] },
  drone: { name: 'UAV drone', when: 'A UAV comes on station', volume: 1, layers: [
    { k: 'hum', dur: 2.6, f0: 220, f1: 240, slide: 2.5, glide: 'linear', wave: 'triangle', attack: 0.4, vol: 0.05 },
  ] },
  sizzle: { name: 'Melting', when: 'A plastic soldier melts', volume: 1, layers: [
    { k: 'noise', dur: 0.7, freq: 5200, q: 1.5, vol: 0.05, filter: 'bandpass', sweep: 2400 },
  ] },
}

/** The walkie-talkie: every radio line goes through this band and crunch. */
export const RADIO = {
  volume: 0.15,          // radio chatter loudness
  low: 420,             // cuts everything below this pitch
  high: 2600,           // and above this one: the narrow, tinny band of an old field set
  ring: 2.5,            // how much the top of the band rings
  crunch: 10,          // distortion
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
  voices: { HQ: 92, Rifles: 124, Para: 138, Gunship: 100, MG: 104, Bazooka: 118, Tank: 84, Flame: 96 } as Record<string, number>,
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
