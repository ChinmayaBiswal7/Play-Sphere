/**
 * Mahabharata 3D — Procedural Vedic Audio Engine (Shankh, Bow, Mace, Astras, Ambient)
 */
export class AudioEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ctx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  _tone(freq, dur, type = 'sine', vol = 0.18, slideTo = null, delay = 0) {
    const ctx = this._ctx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur);
  }

  shankh() {
    this._tone(196, 1.1, 'sawtooth', 0.12, 210, 0);
    this._tone(294, 1.0, 'triangle', 0.15, 304, 0.04);
  }
  bow() { this._tone(520, 0.11, 'triangle', 0.16, 220); }
  melee() { this._tone(150, 0.12, 'square', 0.16, 65); }
  astra() {
    this._tone(130, 0.42, 'sawtooth', 0.22, 38);
    this._tone(340, 0.28, 'triangle', 0.16, 85, 0.04);
  }
  heal() {
    [440, 554, 659].forEach((f, i) => this._tone(f, 0.22, 'sine', 0.14, f * 1.02, i * 0.07));
  }
  questDone() {
    [392, 494, 587, 784].forEach((f, i) => this._tone(f, 0.26, 'triangle', 0.18, f * 1.01, i * 0.09));
  }
}
