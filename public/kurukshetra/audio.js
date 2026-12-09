/**
 * Kurukshetra: Astra Clash 3D — Procedural Vedic War Drums, Shankh Horn & Astra SFX
 */
export class VedicAudio {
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
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    const ctx = this._ctx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur);
  }

  warDrum() {
    this._tone(115, 0.24, 'triangle', 0.30, 48);
    this._tone(65, 0.28, 'sine', 0.28, 35, 0.02);
  }

  shankhHorn() {
    // Deep resonant conch shell harmonic chord
    this._tone(196, 1.05, 'sawtooth', 0.14, 212, 0);
    this._tone(294, 1.00, 'triangle', 0.16, 305, 0.03);
    this._tone(392, 0.90, 'sine', 0.12, 398, 0.06);
  }

  bowTwang() {
    this._tone(440, 0.10, 'triangle', 0.14, 210);
  }

  maceHit() {
    this._tone(160, 0.12, 'square', 0.15, 70);
  }

  agniBlast() {
    this._tone(140, 0.45, 'sawtooth', 0.26, 35);
    this._tone(280, 0.32, 'triangle', 0.18, 60, 0.04);
  }

  towerFall() {
    [130, 95, 70].forEach((f, i) => this._tone(f, 0.42, 'sawtooth', 0.22, 32, i * 0.09));
  }

  victoryFanfare() {
    [392, 494, 587, 784].forEach((f, i) => this._tone(f, 0.32, 'triangle', 0.20, f * 1.01, i * 0.11));
  }
}
