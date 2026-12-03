// @ts-nocheck
// MusicDirector: plays BeepBox songs inside the game's own AudioContext with adaptive layers.
// Ported unchanged from the prototype. Needs the BeepBox synth (MIT, John Nesky).
//
// How layering works: the same BeepBox song is loaded once per layer, and each copy mutes the
// channels that don't belong to its layer. All copies render the same number of samples per
// audio callback, so they stay locked to the same bar and beat. Each layer then gets its own
// smoothly ramped gain. Victory/defeat stingers play once on top while the theme fades out.
/* eslint-disable */
import synthSrc from './vendor/beepbox_synth.min.js?raw'
let beepbox: any = null
// Loads the BeepBox synth as a classic inline script (no eval, so strict CSPs allow it).
export function loadBeepbox() {
  if (beepbox) return beepbox
  const w = window as any
  if (!w.beepbox) { const el = document.createElement('script'); el.textContent = synthSrc; document.head.appendChild(el) }
  beepbox = w.beepbox || new Function(synthSrc + '\n;return beepbox;')()
  return beepbox
}
export class MusicDirector {
  [k: string]: any
  constructor(ctx: AudioContext, destination?: AudioNode) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0.7;
    this.out.connect(destination || ctx.destination);
    this.layers = [];          // {name, synth, gain, target}
    this.stinger = null;       // {synth, gain, target}
    this.intensity = 0;        // 0 = maneuver, 1 = full combat
    this.duck = 1; this.duckTarget = 1; this.duckUntil = 0;
    this.fadeSeconds = 2.0;    // guess: time for a layer to swell in or out
    this.node = null;
    this.scratchL = null; this.scratchR = null;
  }

  _makeSynth(hash, keepChannels, once) {
    const bb = loadBeepbox(); const song = new bb.Song(hash);
    if (keepChannels) song.channels.forEach((c, i) => { c.muted = !keepChannels.includes(i); });
    const synth = new bb.Synth(song);
    synth.samplesPerSecond = this.ctx.sampleRate;
    synth.loopRepeatCount = once ? 0 : -1;
    synth.warmUpSynthesizer(song);
    synth.isPlayingSong = true; // we drive synthesize() ourselves; never call synth.play()
    return synth;
  }

  _ensureNode() {
    if (this.node) return;
    const size = 2048;
    this.node = this.ctx.createScriptProcessor(size, 0, 2);
    this.scratchL = new Float32Array(size); this.scratchR = new Float32Array(size);
    this.node.onaudioprocess = e => this._process(e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1));
    this.node.connect(this.out);
  }

  // layerMap: {base:[channel indices], calm:[...], combat:[...]}, indices in BeepBox channel order.
  playTheme(hash, layerMap) {
    this.stopStinger();
    this.layers = Object.entries(layerMap).map(([name, chans]) => ({
      name, synth: this._makeSynth(hash, chans, false), gain: 0, target: 0,
    }));
    this._retarget(true);
    this._ensureNode();
  }

  setIntensity(x) { this.intensity = Math.max(0, Math.min(1, x)); this._retarget(false); }

  _retarget(snap) {
    const x = this.intensity, t = {base: 1, calm: 0.75 - 0.5 * x, combat: x};
    for (const l of this.layers) {
      l.target = this.stinger ? 0 : (t[l.name] ?? 1);
      if (snap) l.gain = l.target;
    }
  }

  // Lower the music while radio chatter plays. amount 0..1 is the level kept.
  duckFor(seconds, amount = 0.35) {
    this.duckTarget = amount;
    this.duckUntil = this.ctx.currentTime + seconds;
  }

  playStinger(hash) {
    this.stinger = {synth: this._makeSynth(hash, null, true), gain: 1, target: 1};
    this._retarget(false);
    this._ensureNode();
  }
  stopStinger() { this.stinger = null; }

  stop() {
    this.layers = []; this.stinger = null;
    if (this.node) { this.node.disconnect(); this.node.onaudioprocess = null; this.node = null; }
  }

  setVolume(v) { this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }

  _mix(voice, L, R, n, k) {
    const l = this.scratchL, r = this.scratchR;
    l.fill(0); r.fill(0); // synthesize() adds into the buffers
    voice.synth.synthesize(l, r, n, voice.synth.isPlayingSong);
    const g0 = voice.gain, g1 = g0 + (voice.target - g0) * k;
    voice.gain = Math.abs(g1 - voice.target) < 0.001 ? voice.target : g1;
    const d = (voice.gain - g0) / n;
    if (g0 === 0 && voice.gain === 0) return;
    let g = g0;
    for (let i = 0; i < n; i++) { g += d; L[i] += l[i] * g; R[i] += r[i] * g; }
  }

  _process(L, R) {
    const n = L.length;
    L.fill(0); R.fill(0);
    if (this.duckUntil && this.ctx.currentTime > this.duckUntil) { this.duckTarget = 1; this.duckUntil = 0; }
    const secs = n / this.ctx.sampleRate;
    const k = 1 - Math.exp(-secs * 3 / this.fadeSeconds);       // reaches ~95% in fadeSeconds
    for (const layer of this.layers) this._mix(layer, L, R, n, k);
    if (this.stinger) {
      this._mix(this.stinger, L, R, n, 1);
      if (!this.stinger.synth.isPlayingSong) this.stinger = null; // finished; theme stays silent
    }
    const d0 = this.duck;
    this.duck += (this.duckTarget - this.duck) * (1 - Math.exp(-secs / 0.15));
    const dd = (this.duck - d0) / n;
    let d = d0;
    for (let i = 0; i < n; i++) { d += dd; L[i] *= d; R[i] *= d; }
  }
}
