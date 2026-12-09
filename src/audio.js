// Procedural Web Audio API sound effects and driving retro synth bassline

class RetroAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicPlaying = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.7;
    this.masterGain.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.75;
    this.sfxGain.connect(this.masterGain);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.22;
    this.musicGain.connect(this.masterGain);

    // Pre-build 1.5s white noise buffer for gunshots, doors, explosions
    const length = Math.floor(this.ctx.sampleRate * 1.5);
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  startMusic() {
    this.init();
    if (!this.ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    this.musicStep = 0;

    // Classic E1M1-inspired driving thrash-metal bass riff in E minor (140 BPM -> 16th note ~107ms)
    const bassPattern = [
      82.41, 82.41, 164.81, 82.41, 82.41, 146.83, 82.41, 82.41,
      130.81, 82.41, 82.41, 116.54, 82.41, 82.41, 123.47, 130.81,
      82.41, 82.41, 164.81, 82.41, 82.41, 146.83, 82.41, 82.41,
      130.81, 82.41, 82.41, 116.54, 82.41, 98.0, 110.0, 92.5,
    ];

    const stepMs = 112;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const step = this.musicStep % bassPattern.length;
      const freq = bassPattern[step];
      const now = this.ctx.currentTime;

      // Sawtooth + sub square bass pulse
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(step % 4 === 0 ? 780 : 480, now);
      filter.Q.value = 3;

      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.32, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.105);

      // Kick on 0, 8, 16, 24 & snare on 4, 12, 20, 28
      if (step % 8 === 0) {
        this._drumKick(now);
      } else if (step % 8 === 4) {
        this._drumSnare(now);
      } else if (step % 2 === 0) {
        this._drumHat(now);
      }

      this.musicStep++;
    }, stepMs);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _drumKick(now) {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
    env.gain.setValueAtTime(0.45, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  _drumSnare(now) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1600;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.24, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);
    src.start(now);
    src.stop(now + 0.1);
  }

  _drumHat(now) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.08, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);
    src.start(now);
    src.stop(now + 0.04);
  }

  _noiseBurst({ duration = 0.15, filterType = 'lowpass', freq = 1400, q = 1, gain = 0.5, delay = 0 } = {}) {
    if (!this.ctx || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.value = q;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  _tone({ type = 'square', startFreq = 440, endFreq = 220, duration = 0.15, gain = 0.3, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playWeapon(weaponId) {
    this.init();
    if (!this.ctx || this.muted) return;
    switch (weaponId) {
      case 'fist':
        this._noiseBurst({ duration: 0.08, filterType: 'bandpass', freq: 500, gain: 0.35 });
        this._tone({ type: 'triangle', startFreq: 160, endFreq: 55, duration: 0.09, gain: 0.35 });
        break;
      case 'pistol':
        this._noiseBurst({ duration: 0.14, filterType: 'lowpass', freq: 2400, gain: 0.55 });
        this._tone({ type: 'sawtooth', startFreq: 320, endFreq: 75, duration: 0.11, gain: 0.3 });
        break;
      case 'shotgun':
        this._noiseBurst({ duration: 0.32, filterType: 'lowpass', freq: 1850, gain: 0.85 });
        this._tone({ type: 'sawtooth', startFreq: 170, endFreq: 42, duration: 0.22, gain: 0.45 });
        // Pump-action rack click
        this._noiseBurst({ duration: 0.06, filterType: 'bandpass', freq: 2400, gain: 0.22, delay: 0.27 });
        this._noiseBurst({ duration: 0.06, filterType: 'bandpass', freq: 1900, gain: 0.22, delay: 0.36 });
        break;
      case 'chaingun':
        this._noiseBurst({ duration: 0.09, filterType: 'bandpass', freq: 2100, gain: 0.48 });
        this._tone({ type: 'square', startFreq: 260, endFreq: 95, duration: 0.07, gain: 0.24 });
        break;
      case 'plasma':
        this._tone({ type: 'sawtooth', startFreq: 980, endFreq: 240, duration: 0.13, gain: 0.28 });
        this._tone({ type: 'sine', startFreq: 1450, endFreq: 420, duration: 0.12, gain: 0.22 });
        break;
    }
  }

  playDoor() {
    this.init();
    this._noiseBurst({ duration: 0.38, filterType: 'lowpass', freq: 380, gain: 0.32 });
    this._tone({ type: 'sawtooth', startFreq: 92, endFreq: 68, duration: 0.35, gain: 0.16 });
  }

  playLocked() {
    this.init();
    this._tone({ type: 'square', startFreq: 180, endFreq: 130, duration: 0.09, gain: 0.25 });
    this._tone({ type: 'square', startFreq: 130, endFreq: 95, duration: 0.12, gain: 0.22, delay: 0.09 });
  }

  playPickup(type = 'item') {
    this.init();
    if (type === 'weapon' || type === 'key') {
      this._tone({ type: 'square', startFreq: 523, endFreq: 659, duration: 0.09, gain: 0.24 });
      this._tone({ type: 'square', startFreq: 784, endFreq: 1046, duration: 0.16, gain: 0.24, delay: 0.08 });
    } else {
      this._tone({ type: 'triangle', startFreq: 480, endFreq: 860, duration: 0.11, gain: 0.26 });
    }
  }

  playEnemyPain() {
    this.init();
    this._tone({ type: 'sawtooth', startFreq: 250, endFreq: 110, duration: 0.13, gain: 0.22 });
  }

  playEnemyDeath(kind = 'human') {
    this.init();
    if (kind === 'demon' || kind === 'caco' || kind === 'imp') {
      this._tone({ type: 'sawtooth', startFreq: 310, endFreq: 52, duration: 0.34, gain: 0.3 });
      this._noiseBurst({ duration: 0.22, filterType: 'lowpass', freq: 900, gain: 0.25 });
    } else {
      this._tone({ type: 'sawtooth', startFreq: 230, endFreq: 65, duration: 0.26, gain: 0.28 });
      this._noiseBurst({ duration: 0.18, filterType: 'lowpass', freq: 1100, gain: 0.22 });
    }
  }

  playFireball() {
    this.init();
    this._noiseBurst({ duration: 0.18, filterType: 'bandpass', freq: 1100, gain: 0.3 });
    this._tone({ type: 'sawtooth', startFreq: 540, endFreq: 180, duration: 0.16, gain: 0.18 });
  }

  playExplosion() {
    this.init();
    this._noiseBurst({ duration: 0.65, filterType: 'lowpass', freq: 650, gain: 0.9 });
    this._tone({ type: 'sawtooth', startFreq: 110, endFreq: 28, duration: 0.55, gain: 0.5 });
  }

  playPlayerHurt() {
    this.init();
    this._tone({ type: 'sawtooth', startFreq: 170, endFreq: 70, duration: 0.18, gain: 0.36 });
    this._noiseBurst({ duration: 0.1, filterType: 'lowpass', freq: 700, gain: 0.25 });
  }

  playSwitch() {
    this.init();
    this._tone({ type: 'square', startFreq: 340, endFreq: 680, duration: 0.08, gain: 0.25 });
    this._tone({ type: 'square', startFreq: 680, endFreq: 1020, duration: 0.14, gain: 0.25, delay: 0.08 });
  }
}

export const audio = new RetroAudio();
