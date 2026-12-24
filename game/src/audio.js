// Tiny synthesized soundscape: gamelan-ish plucks for pickups and
// deliveries, a soft wave wash, and a puttering engine while driving.
// Everything is generated with WebAudio; no audio files ship with the game.

export class SoundBox {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWaves();
  }

  startWaves() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 480;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    lfo.start();
  }

  pluck(freq, when = 0, dur = 0.5, vol = 0.22) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const harm = ctx.createOscillator();
    harm.type = "sine";
    harm.frequency.value = freq * 2.76;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.35;
    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    harm.start(t);
    osc.stop(t + dur + 0.05);
    harm.stop(t + dur + 0.05);
  }

  pickup() {
    this.pluck(659.25, 0, 0.4);
    this.pluck(987.77, 0.09, 0.55);
  }

  deliver() {
    // A short pelog-flavoured arpeggio.
    [523.25, 587.33, 698.46, 880.0, 1046.5].forEach((f, i) =>
      this.pluck(f, i * 0.11, 0.7, 0.24));
  }

  fanfare() {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      this.pluck(f, i * 0.14, 1.0, 0.26));
  }

  thud() {
    this.pluck(98, 0, 0.18, 0.3);
  }

  setEngine(on, speedRatio = 0) {
    if (!this.ctx) return;
    if (on && !this.engineOsc) {
      const ctx = this.ctx;
      this.engineOsc = ctx.createOscillator();
      this.engineOsc.type = "sawtooth";
      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0.0;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 320;
      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();
    }
    if (this.engineOsc) {
      const target = on ? 0.035 + speedRatio * 0.05 : 0;
      this.engineGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
      this.engineOsc.frequency.setTargetAtTime(
        55 + speedRatio * 85, this.ctx.currentTime, 0.1);
      if (!on) {
        const osc = this.engineOsc;
        this.engineOsc = null;
        setTimeout(() => { try { osc.stop(); } catch { /* already stopped */ } }, 600);
      }
    }
  }
}
