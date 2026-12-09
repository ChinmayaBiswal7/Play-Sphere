/**
 * Gully Cricket 3D — Procedural WebAudio SFX (Willow Bat, Bounce, Stumps, Window Glass Shatter, Crowd)
 */
export class GullyAudio {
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
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  _noiseBurst(dur, vol = 0.16, filterFreq = 1800, delay = 0) {
    const ctx = this._ctx();
    if (!ctx) return;
    const sampleCount = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.45));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime + delay);
  }

  batHit(quality = 'GOOD') {
    if (quality === 'PERFECT') {
      this._tone(280, 0.10, 'triangle', 0.34, 95);
      this._noiseBurst(0.09, 0.28, 2200);
    } else if (quality === 'EDGE') {
      this._tone(640, 0.06, 'triangle', 0.18, 380);
      this._noiseBurst(0.05, 0.14, 3400);
    } else {
      this._tone(210, 0.09, 'triangle', 0.24, 90);
      this._noiseBurst(0.07, 0.18, 1700);
    }
  }

  ballBounce(speed = 12) {
    const vol = Math.min(0.24, 0.06 + speed * 0.008);
    this._tone(165, 0.07, 'sine', vol, 75);
  }

  wallThud() {
    this._tone(110, 0.12, 'triangle', 0.25, 52);
  }

  stumpSmash() {
    this._tone(340, 0.14, 'sawtooth', 0.22, 130, 0);
    this._tone(510, 0.12, 'triangle', 0.20, 210, 0.04);
    this._noiseBurst(0.18, 0.25, 1900, 0.02);
  }

  glassShatter() {
    [2400, 3200, 4100, 1850, 3600].forEach((f, idx) => {
      this._tone(f, 0.12, 'sine', 0.12, f * 0.6, idx * 0.035);
    });
    this._noiseBurst(0.32, 0.30, 4600, 0);
  }

  crowdCheer() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this._tone(f, 0.24, 'triangle', 0.16, f * 1.01, i * 0.08);
    });
    this._noiseBurst(0.55, 0.15, 1100, 0.05);
  }

  wicketGroan() {
    this._tone(260, 0.36, 'sawtooth', 0.20, 88);
  }

  uiClick() {
    this._tone(620, 0.05, 'sine', 0.09, 780);
  }
}
