/**
 * Motor de Audio Procedural (Web Audio API)
 * Banda sonora japonesa en escala pentatónica tradicional (arpegios de koto, taiko y drones)
 * que cambia dinámicamente entre combate sombrío/tenso y amanecer purificado,
 * más SFX procedurales: Tessaiga, flecha purificadora, lluvia, truenos, latidos y aliados.
 */
(function (global) {
  'use strict';

  class ProceduralAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.rainGain = null;
      this.rainSource = null;

      this.enabled = true;
      this.initialized = false;
      this.mode = 'storm'; // 'storm' | 'purified' | 'title'
      this.intensity = 0.4;
      this.stepIndex = 0;
      this.nextNoteTime = 0;
      this.timerId = null;
      this.heartbeatTimer = 0;

      // Escala In-sen (pentatónica oscura japonesa): D, Eb, G, A, C (en Hz base D4=293.66)
      this.darkScale = [146.83, 155.56, 196.0, 220.0, 261.63, 293.66, 311.13, 392.0, 440.0, 523.25, 587.33];
      // Escala Yo / Hirajoshi luminosa (pentatónica serena): D, E, G, A, B
      this.brightScale = [146.83, 164.81, 196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25];
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended' && this.enabled) {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.82 : 0.0;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.48;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;
      this.sfxGain.connect(this.masterGain);

      this.setupRainAmbience();
      this.initialized = true;
      this.nextNoteTime = this.ctx.currentTime + 0.08;
      this.startSequencer();
    }

    setupRainAmbience() {
      if (!this.ctx) return;
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Ruido rosa suave para lluvia
        output[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = output[i];
        output[i] *= 2.4;
      }

      this.rainSource = this.ctx.createBufferSource();
      this.rainSource.buffer = noiseBuffer;
      this.rainSource.loop = true;

      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1150;
      bandpass.Q.value = 0.65;

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.0;

      this.rainSource.connect(bandpass);
      bandpass.connect(this.rainGain);
      this.rainGain.connect(this.masterGain);
      this.rainSource.start();
    }

    setEnabled(flag) {
      this.enabled = !!flag;
      if (!this.initialized && this.enabled) {
        this.init();
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(this.enabled ? 0.82 : 0.0, now, 0.04);
        if (this.enabled && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      }
    }

    toggle() {
      this.setEnabled(!this.enabled);
      return this.enabled;
    }

    setWeatherState(mode, rainIntensity = 0) {
      this.mode = mode;
      if (!this.initialized || !this.rainGain) return;
      const now = this.ctx.currentTime;
      const targetRain = mode === 'storm' ? Math.min(0.24, 0.06 + rainIntensity * 0.16) : 0.0;
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.45);
    }

    startSequencer() {
      if (this.timerId) clearInterval(this.timerId);
      this.timerId = setInterval(() => {
        if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
        const lookAhead = 0.16;
        while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
          this.scheduleStep(this.stepIndex, this.nextNoteTime);
          const stepDur = this.mode === 'purified' ? 0.34 : 0.24;
          this.nextNoteTime += stepDur;
          this.stepIndex = (this.stepIndex + 1) % 16;
        }
      }, 45);
    }

    scheduleStep(step, time) {
      if (this.mode === 'purified') {
        // Arpegio luminoso de Koto en escala pentatónica serena
        const pattern = [5, 7, 9, 10, 9, 7, 6, 8, 5, 7, 10, 11, 9, 7, 6, 5];
        const freq = this.brightScale[pattern[step] % this.brightScale.length];
        this.playKoto(freq, time, 0.55, 0.22);
        if (step % 4 === 0) {
          this.playKoto(this.brightScale[0], time, 1.1, 0.16);
        }
        if (step === 0 || step === 8) {
          this.playTaiko(time, 0.18, 68);
        }
      } else {
        // Tema tenso survival-horror japonés (escala In-sen)
        const darkPattern = [0, 3, 1, 5, 4, 3, 1, 2, 0, 5, 6, 4, 3, 1, 2, 1];
        if (step % 2 === 0 || step === 7 || step === 15) {
          const noteIdx = darkPattern[step];
          const freq = this.darkScale[noteIdx % this.darkScale.length];
          this.playKoto(freq, time, 0.38, 0.19);
        }
        // Pulso sutil de Taiko y drone en el compás
        if (step === 0 || step === 6 || step === 10) {
          this.playTaiko(time, step === 0 ? 0.34 : 0.2, step === 0 ? 52 : 62);
        }
        if (step === 0) {
          this.playDarkDrone(this.darkScale[0] * 0.5, time, 1.8);
        }
      }
    }

    playKoto(freq, time, duration = 0.45, vol = 0.2) {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      harm.type = 'sawtooth';
      harm.frequency.setValueAtTime(freq * 2, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.mode === 'purified' ? 3200 : 1900, time);
      filter.frequency.exponentialRampToValueAtTime(480, time + duration);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      const harmGain = this.ctx.createGain();
      harmGain.gain.value = 0.26;

      osc.connect(filter);
      harm.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(time);
      harm.start(time);
      osc.stop(time + duration + 0.02);
      harm.stop(time + duration + 0.02);
    }

    playTaiko(time, vol = 0.3, startFreq = 58) {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq * 1.9, time);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 0.65, time + 0.24);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.34);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.36);
    }

    playDarkDrone(freq, time, duration) {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 210;

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.09, time + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    }

    // --- Efectos de Sonido (SFX) ---

    playSlash(level = 1) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      // Ruido filtrado para corte de aire
      const len = Math.floor(this.ctx.sampleRate * 0.16);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1700 + level * 140, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.15);
      filter.Q.value = 1.6;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      noise.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      noise.start(now);

      // Filo metálico espiritual
      const blade = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      blade.type = 'triangle';
      blade.frequency.setValueAtTime(520 + level * 35, now);
      blade.frequency.exponentialRampToValueAtTime(190, now + 0.12);
      bg.gain.setValueAtTime(0.16, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      blade.connect(bg);
      bg.connect(this.sfxGain);
      blade.start(now);
      blade.stop(now + 0.14);
    }

    playArrow() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    playHit(heavy = false) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = heavy ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(heavy ? 180 : 250, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + (heavy ? 0.18 : 0.1));
      gain.gain.setValueAtTime(heavy ? 0.25 : 0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.19 : 0.11));
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    playJump(doubleJump = false) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(doubleJump ? 340 : 220, now);
      osc.frequency.exponentialRampToValueAtTime(doubleJump ? 680 : 410, now + 0.12);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    playThunder() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 1.1);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, now);
      lp.frequency.exponentialRampToValueAtTime(75, now + 1.0);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      src.start(now);
    }

    playHeartbeat() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      [0, 0.18].forEach((offset, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + offset);
        osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.14);
        g.gain.setValueAtTime(idx === 0 ? 0.24 : 0.16, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
    }

    playAllyOrUltimate(kind) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      if (kind === 'ultimate') {
        [293.66, 392.0, 587.33, 880.0].forEach((f, idx) => {
          this.playKoto(f, now + idx * 0.045, 0.85, 0.24);
        });
        this.playTaiko(now, 0.45, 48);
      } else if (kind === 'miroku') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.7);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 420;
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.78);
      } else if (kind === 'sango') {
        for (let i = 0; i < 4; i++) {
          const t = now + i * 0.14;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(360, t);
          osc.frequency.exponentialRampToValueAtTime(620, t + 0.1);
          g.gain.setValueAtTime(0.14, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
          osc.connect(g);
          g.connect(this.sfxGain);
          osc.start(t);
          osc.stop(t + 0.13);
        }
      } else if (kind === 'sesshomaru') {
        this.playKoto(659.25, now, 0.5, 0.25);
        this.playKoto(987.77, now + 0.05, 0.65, 0.22);
        this.playSlash(10);
      }
    }

    playPurifyChime() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const notes = [293.66, 392.0, 493.88, 587.33, 783.99];
      notes.forEach((f, idx) => {
        this.playKoto(f, now + idx * 0.09, 1.3, 0.24);
      });
    }
  }

  global.Game = global.Game || {};
  global.Game.Audio = new ProceduralAudio();
})(window);
