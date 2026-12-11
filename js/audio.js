(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.muted = false;
      this.musicEnabled = true;
      this.musicTimer = null;
      this.musicStep = 0;
      this.lastShootTime = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.masterGain);
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
      }
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = Boolean(enabled);
      if (!this.musicEnabled) {
        this.stopMusic();
      }
    }

    startMusic() {
      if (!this.musicEnabled || this.musicTimer || !this.ctx) return;
      const bassNotes = [55, 55, 65.41, 73.42, 55, 55, 82.41, 65.41];
      const arpNotes = [220, 261.63, 329.63, 392, 440, 392, 329.63, 261.63];

      this.musicTimer = global.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.musicEnabled) return;
        const now = this.ctx.currentTime;
        const idx = this.musicStep % bassNotes.length;

        // Driving synthwave sub-bass pulse
        const bassOsc = this.ctx.createOscillator();
        const bassFilter = this.ctx.createBiquadFilter();
        const bassEnv = this.ctx.createGain();

        bassOsc.type = 'sawtooth';
        bassOsc.frequency.setValueAtTime(bassNotes[idx], now);
        bassFilter.type = 'lowpass';
        bassFilter.frequency.setValueAtTime(260, now);
        bassFilter.frequency.exponentialRampToValueAtTime(95, now + 0.19);

        bassEnv.gain.setValueAtTime(0.001, now);
        bassEnv.gain.linearRampToValueAtTime(0.32, now + 0.015);
        bassEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        bassOsc.connect(bassFilter);
        bassFilter.connect(bassEnv);
        bassEnv.connect(this.musicGain);
        bassOsc.start(now);
        bassOsc.stop(now + 0.21);

        // Subtle high space arpeggio every second beat
        if (this.musicStep % 2 === 0) {
          const arpOsc = this.ctx.createOscillator();
          const arpEnv = this.ctx.createGain();
          arpOsc.type = 'triangle';
          arpOsc.frequency.setValueAtTime(arpNotes[(this.musicStep / 2) % arpNotes.length], now);
          arpEnv.gain.setValueAtTime(0.001, now);
          arpEnv.gain.linearRampToValueAtTime(0.09, now + 0.02);
          arpEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

          arpOsc.connect(arpEnv);
          arpEnv.connect(this.musicGain);
          arpOsc.start(now);
          arpOsc.stop(now + 0.26);
        }

        this.musicStep += 1;
      }, 210);
    }

    stopMusic() {
      if (this.musicTimer) {
        global.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    playShoot(weaponId) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastShootTime < 0.045) return;
      this.lastShootTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (weaponId === 0) {
        // Pulse laser
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(760, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.08);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (weaponId === 1) {
        // Spread vulcan
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
        gain.gain.setValueAtTime(0.13, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (weaponId === 2) {
        // Seeker missile launch
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.16);
      } else {
        // Plasma lance
        osc.type = 'square';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.2);
      }
    }

    playHit() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.045);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    playExplosion(scale = 1) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const duration = Math.min(0.65, 0.18 * scale);
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.4);
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(700 / Math.max(0.7, scale * 0.5), now);
      filter.frequency.exponentialRampToValueAtTime(75, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(Math.min(0.45, 0.22 * scale), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
    }

    playPowerup() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.045;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    }

    playDash() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.16);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    playNova() {
      if (!this.ctx || this.muted) return;
      this.playExplosion(2.8);
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.55);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.6);
    }

    playBossWarning() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.28;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, t);
        osc.frequency.linearRampToValueAtTime(340, t + 0.2);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.25);
      }
    }

    playLevelClear() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((freq, i) => {
        const t = now + i * 0.08;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.27);
      });
    }

    playPlayerDamage() {
      if (!this.ctx || this.muted) return;
      this.playExplosion(1.3);
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.2);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.23);
    }
  }

  global.SpaceShooter = global.SpaceShooter || {};
  global.SpaceShooter.SoundEngine = SoundEngine;
})(window);
