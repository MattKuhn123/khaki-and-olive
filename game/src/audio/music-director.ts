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
    // a side tap for the Soundtrack visualizer: it listens, it changes nothing
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 256; this.analyser.smoothingTimeConstant = 0.7; this.out.connect(this.analyser);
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
    // phones: a bigger buffer gives the synth more slack, so a busy frame doesn't crackle (music latency doesn't matter)
    const size = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 8192 : 2048;
    this.node = this.ctx.createScriptProcessor(size, 0, 2);
    this.scratchL = new Float32Array(size); this.scratchR = new Float32Array(size);
    this.node.onaudioprocess = e => this._process(e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1));
    this.node.connect(this.out);
  }

  // layerMap: {base:[channel indices], calm:[...], combat:[...]}, indices in BeepBox channel order.
  playTheme(hash, layerMap) {
    // whatever is still sounding (an outro, the last theme) fades out quickly underneath instead of cutting off
    this.tails = (this.layers || []).filter(l => l.gain > 0.001 && l.synth.isPlayingSong).map(l => ({...l, target: 0}));
    this.stopStinger(); this.outroBar = this.outroEnd = undefined; this.outroFading = false;
    this.layers = Object.entries(layerMap).map(([name, chans]) => ({
      name, synth: this._makeSynth(hash, chans, false), gain: 0, target: 0,
    }));
    this._retarget(true);
    this._ensureNode();
  }

  setIntensity(x) { this.intensity = Math.max(0, Math.min(1, x)); this._retarget(false); }

  _retarget(snap) {
    const x = this.intensity, t = {base: 1, calm: 0.75 - 0.5 * x, combat: x};
    if (this.outroBar === -1) return; // outro plays every layer at full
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

  // End the theme with its own outro instead of a stinger: finish the bar that's playing,
  // then every layer jumps to outroBar (0-based), stops looping and plays to the song's end at full.
  // endBar (optional, 0-based): when the song reaches it, the outro rings out for ~1 s and stops (skips trailing empty bars).
  playOutro(outroBar, endBar) {
    if (!this.layers.length) return;
    this.outroBar = outroBar; this.outroEnd = endBar;
    this.onOutroDone = null;
  }
  get outroPlaying() { return this.outroBar === -1; }

  _startOutro() {
    for (const l of this.layers) { l.synth.goToBar(this.outroBar); l.synth.snapToBar(); l.synth.loopRepeatCount = 0; l.target = 1; }
    this.outroBar = -1;
  }

  stop() {
    this.layers = []; this.tails = []; this.stinger = null; this.outroBar = undefined;
    if (this.node) { this.node.disconnect(); this.node.onaudioprocess = null; this.node = null; }
  }

  setVolume(v) { this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }

  _mix(voice, L, R, n, k, off = 0) {
    const l = this.scratchL, r = this.scratchR;
    l.fill(0); r.fill(0); // synthesize() adds into the buffers
    voice.synth.synthesize(l, r, n, voice.synth.isPlayingSong);
    const g0 = voice.gain, g1 = g0 + (voice.target - g0) * k;
    voice.gain = Math.abs(g1 - voice.target) < 0.001 ? voice.target : g1;
    const d = (voice.gain - g0) / n;
    if (g0 === 0 && voice.gain === 0) return;
    let g = g0;
    for (let i = 0; i < n; i++) { g += d; L[off + i] += l[i] * g; R[off + i] += r[i] * g; }
  }

  _process(L, R) {
    const n = L.length;
    L.fill(0); R.fill(0);
    if (this.duckUntil && this.ctx.currentTime > this.duckUntil) { this.duckTarget = 1; this.duckUntil = 0; }
    const secs = n / this.ctx.sampleRate;
    const k = 1 - Math.exp(-secs * 3 / this.fadeSeconds);       // reaches ~95% in fadeSeconds
    if (this.outroBar >= 0) {
      // waiting for the bar line: render in small chunks so the jump lands within a few ms of it
      const C = 128, kc = 1 - Math.exp(-(C / this.ctx.sampleRate) * 3 / this.fadeSeconds);
      for (let off = 0; off < n; off += C) {
        const m = Math.min(C, n - off), bar0 = this.layers[0].synth.bar;
        for (const layer of this.layers) this._mix(layer, L, R, m, this.outroBar >= 0 ? kc : 1 - Math.exp(-(m / this.ctx.sampleRate) / 0.05), off);
        if (this.outroBar >= 0 && this.layers[0].synth.bar !== bar0) this._startOutro();
      }
    } else {
      if (this.outroBar === -1 && this.outroEnd != null && this.layers.length && this.layers[0].synth.bar >= this.outroEnd) {
        for (const l of this.layers) l.target = 0; this.outroFading = true;
      }
      const ko = this.outroFading ? 1 - Math.exp(-secs / 0.35) : this.outroBar === -1 ? 1 - Math.exp(-secs / 0.05) : k; // outro: snap layers to full quickly
      for (const layer of this.layers) this._mix(layer, L, R, n, ko);
      if (this.outroBar === -1 && this.layers.length && (!this.layers[0].synth.isPlayingSong || (this.outroFading && this.layers.every(l => l.gain === 0)))) { this.layers = []; this.outroBar = this.outroEnd = undefined; this.outroFading = false; }
    }
    if (this.tails && this.tails.length) {
      const kt = 1 - Math.exp(-secs / 0.12); // ~0.4 s fade
      for (const t of this.tails) this._mix(t, L, R, n, kt);
      this.tails = this.tails.filter(t => t.gain > 0);
    }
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
