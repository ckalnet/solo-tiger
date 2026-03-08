import Phaser from 'phaser';

/**
 * Centralized audio manager using Phaser's Web Audio.
 * Generates all SFX procedurally at runtime using Web Audio API oscillators.
 * No external audio files needed.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private sfxVolume: number = 0.5;
  private musicVolume: number = 0.3;
  private muted: boolean = false;

  // Current music oscillators (for stopping)
  private currentMusic: OscillatorNode[] = [];
  private musicTimeout: ReturnType<typeof setTimeout> | null = null;

  // Loaded audio buffers (for real .wav samples)
  private growlBuffer: AudioBuffer | null = null;

  constructor(scene: Phaser.Scene) {
    this.initAudioContext();
    this.loadGrowlBuffer(scene);
  }

  /** Decode the Phaser-loaded growl.wav into a Web Audio buffer */
  private loadGrowlBuffer(scene: Phaser.Scene): void {
    if (!this.ctx) return;
    try {
      const audioCache = scene.cache.audio;
      if (audioCache.exists('growl')) {
        // Phaser stores decoded audio as an AudioBuffer or raw ArrayBuffer depending on version
        const cached = audioCache.get('growl');
        if (cached instanceof AudioBuffer) {
          this.growlBuffer = cached;
        } else if (cached instanceof ArrayBuffer || cached?.buffer instanceof ArrayBuffer) {
          const raw = cached instanceof ArrayBuffer ? cached : cached.buffer;
          this.ctx.decodeAudioData(raw.slice(0)).then((buf) => {
            this.growlBuffer = buf;
          }).catch(() => {
            // Fallback: will use synth roar
          });
        }
      }
    } catch {
      // Growl asset not available — will fall back to synth
    }
  }

  private initAudioContext(): void {
    try {
      this.ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);
    } catch {
      console.warn('Web Audio API not available');
    }
  }

  private ensureContext(): boolean {
    if (!this.ctx || !this.sfxGain || !this.musicGain) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  // ─── SFX ──────────────────────────────────────────────

  /** Short percussive hit — bite attack */
  playBite(): void {
    if (!this.ensureContext()) return;
    this.playSynth({
      type: 'sawtooth',
      freq: 200,
      freqEnd: 80,
      duration: 0.08,
      gain: 0.4,
    });
  }

  /** Wider swipe sound — claw attack */
  playClaw(): void {
    if (!this.ensureContext()) return;
    // Noise-like swipe
    this.playSynth({
      type: 'sawtooth',
      freq: 400,
      freqEnd: 150,
      duration: 0.12,
      gain: 0.35,
    });
    this.playSynth({
      type: 'square',
      freq: 800,
      freqEnd: 200,
      duration: 0.08,
      gain: 0.15,
      delay: 0.02,
    });
  }

  /** Whoosh + thud — pounce */
  playPounce(): void {
    if (!this.ensureContext()) return;
    // Whoosh (rising)
    this.playSynth({
      type: 'sine',
      freq: 100,
      freqEnd: 600,
      duration: 0.2,
      gain: 0.3,
    });
    // Thud on landing
    this.playSynth({
      type: 'sine',
      freq: 80,
      freqEnd: 30,
      duration: 0.15,
      gain: 0.5,
      delay: 0.25,
    });
  }

  /** Tiger growl/roar — plays growl.wav sample if available, falls back to synth */
  playRoar(): void {
    if (!this.ensureContext()) return;

    if (this.growlBuffer && this.ctx && this.sfxGain) {
      const source = this.ctx.createBufferSource();
      source.buffer = this.growlBuffer;

      const env = this.ctx.createGain();
      env.gain.value = 0.6;

      source.connect(env);
      env.connect(this.sfxGain);
      source.start();
      return;
    }

    // Fallback: procedural synth roar
    this.playSynth({
      type: 'sawtooth',
      freq: 80,
      freqEnd: 60,
      duration: 0.5,
      gain: 0.5,
    });
    this.playSynth({
      type: 'sine',
      freq: 120,
      freqEnd: 40,
      duration: 0.6,
      gain: 0.3,
      delay: 0.05,
    });
  }

  /** Enemy hit feedback */
  playEnemyHit(): void {
    if (!this.ensureContext()) return;
    this.playSynth({
      type: 'square',
      freq: 300,
      freqEnd: 150,
      duration: 0.06,
      gain: 0.25,
    });
  }

  /** Player takes damage */
  playPlayerHit(): void {
    if (!this.ensureContext()) return;
    this.playSynth({
      type: 'sawtooth',
      freq: 250,
      freqEnd: 100,
      duration: 0.15,
      gain: 0.4,
    });
    this.playSynth({
      type: 'sine',
      freq: 150,
      freqEnd: 60,
      duration: 0.2,
      gain: 0.3,
      delay: 0.05,
    });
  }

  /** Enemy dies */
  playEnemyDeath(): void {
    if (!this.ensureContext()) return;
    this.playSynth({
      type: 'square',
      freq: 500,
      freqEnd: 80,
      duration: 0.25,
      gain: 0.3,
    });
  }

  /** Pickup collected */
  playPickup(): void {
    if (!this.ensureContext()) return;
    this.playSynth({
      type: 'sine',
      freq: 440,
      freqEnd: 880,
      duration: 0.1,
      gain: 0.3,
    });
    this.playSynth({
      type: 'sine',
      freq: 660,
      freqEnd: 1320,
      duration: 0.1,
      gain: 0.2,
      delay: 0.08,
    });
  }

  /** Upgrade selected chime */
  playUpgrade(): void {
    if (!this.ensureContext()) return;
    const notes = [523, 659, 784]; // C5, E5, G5
    notes.forEach((freq, i) => {
      this.playSynth({
        type: 'sine',
        freq,
        freqEnd: freq,
        duration: 0.2,
        gain: 0.25,
        delay: i * 0.1,
      });
    });
  }

  /** Door unlock */
  playDoorUnlock(): void {
    if (!this.ensureContext()) return;
    this.playSynth({
      type: 'triangle',
      freq: 300,
      freqEnd: 600,
      duration: 0.15,
      gain: 0.3,
    });
  }

  /** Room cleared fanfare */
  playRoomCleared(): void {
    if (!this.ensureContext()) return;
    const notes = [392, 494, 587, 784]; // G4, B4, D5, G5
    notes.forEach((freq, i) => {
      this.playSynth({
        type: 'triangle',
        freq,
        freqEnd: freq,
        duration: 0.15,
        gain: 0.25,
        delay: i * 0.08,
      });
    });
  }

  /** Player dodge */
  playDodge(): void {
    if (!this.ensureContext()) return;
    this.playSynth({
      type: 'sine',
      freq: 600,
      freqEnd: 1200,
      duration: 0.06,
      gain: 0.2,
    });
  }

  /** Player revive */
  playRevive(): void {
    if (!this.ensureContext()) return;
    const notes = [262, 330, 392, 523]; // C4, E4, G4, C5
    notes.forEach((freq, i) => {
      this.playSynth({
        type: 'sine',
        freq,
        freqEnd: freq * 1.01, // slight vibrato
        duration: 0.25,
        gain: 0.3,
        delay: i * 0.12,
      });
    });
  }

  /** UI button click */
  playUIClick(): void {
    if (!this.ensureContext()) return;
    this.playSynth({
      type: 'square',
      freq: 800,
      freqEnd: 800,
      duration: 0.03,
      gain: 0.15,
    });
  }

  /** Player death */
  playPlayerDeath(): void {
    if (!this.ensureContext()) return;
    const notes = [400, 350, 280, 200, 120];
    notes.forEach((freq, i) => {
      this.playSynth({
        type: 'sawtooth',
        freq,
        freqEnd: freq * 0.7,
        duration: 0.3,
        gain: 0.25,
        delay: i * 0.15,
      });
    });
  }

  // ─── Music ──────────────────────────────────────────────

  /** Simple looping procedural music — ambient/menacing feel */
  playMenuMusic(): void {
    this.stopMusic();
    if (!this.ensureContext()) return;
    this.loopMusic([
      // Low pads cycling through a minor progression
      { freq: 110, type: 'sine', gain: 0.15, duration: 2 },    // A2
      { freq: 130.81, type: 'sine', gain: 0.15, duration: 2 }, // C3
      { freq: 98, type: 'sine', gain: 0.15, duration: 2 },     // G2
      { freq: 116.54, type: 'sine', gain: 0.15, duration: 2 }, // Bb2
    ], true);
  }

  playGameMusic(): void {
    this.stopMusic();
    if (!this.ensureContext()) return;
    this.loopMusic([
      { freq: 146.83, type: 'sawtooth', gain: 0.08, duration: 1 },   // D3
      { freq: 164.81, type: 'sawtooth', gain: 0.08, duration: 1 },   // E3
      { freq: 174.61, type: 'sawtooth', gain: 0.08, duration: 0.5 }, // F3
      { freq: 164.81, type: 'sawtooth', gain: 0.08, duration: 0.5 }, // E3
      { freq: 146.83, type: 'sawtooth', gain: 0.08, duration: 1 },   // D3
      { freq: 130.81, type: 'sawtooth', gain: 0.08, duration: 1 },   // C3
    ], true);
  }

  playBossMusic(): void {
    this.stopMusic();
    if (!this.ensureContext()) return;
    this.loopMusic([
      { freq: 82.41, type: 'sawtooth', gain: 0.12, duration: 0.5 },  // E2
      { freq: 82.41, type: 'sawtooth', gain: 0.12, duration: 0.25 },
      { freq: 98, type: 'sawtooth', gain: 0.12, duration: 0.25 },    // G2
      { freq: 82.41, type: 'sawtooth', gain: 0.12, duration: 0.5 },
      { freq: 77.78, type: 'sawtooth', gain: 0.12, duration: 0.5 },  // Eb2
      { freq: 73.42, type: 'sawtooth', gain: 0.12, duration: 0.5 },  // D2
    ], true);
  }

  stopMusic(): void {
    for (const osc of this.currentMusic) {
      try { osc.stop(); } catch { /* already stopped */ }
    }
    this.currentMusic = [];
    if (this.musicTimeout) {
      clearTimeout(this.musicTimeout);
      this.musicTimeout = null;
    }
  }

  // ─── Volume Control ────────────────────────────────────

  toggleMute(): void {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : 1;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume;
  }

  setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicGain) this.musicGain.gain.value = this.musicVolume;
  }

  destroy(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }

  // ─── Internal ──────────────────────────────────────────

  private playSynth(opts: {
    type: OscillatorType;
    freq: number;
    freqEnd: number;
    duration: number;
    gain: number;
    delay?: number;
  }): void {
    if (!this.ctx || !this.sfxGain) return;

    const startTime = this.ctx.currentTime + (opts.delay || 0);

    const osc = this.ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(opts.freq, startTime);
    osc.frequency.linearRampToValueAtTime(opts.freqEnd, startTime + opts.duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0, startTime);
    env.gain.linearRampToValueAtTime(opts.gain, startTime + 0.005);
    env.gain.linearRampToValueAtTime(0, startTime + opts.duration);

    osc.connect(env);
    env.connect(this.sfxGain);

    osc.start(startTime);
    osc.stop(startTime + opts.duration + 0.01);
  }

  private loopMusic(
    notes: { freq: number; type: OscillatorType; gain: number; duration: number }[],
    loop: boolean,
  ): void {
    if (!this.ctx || !this.musicGain) return;

    let offset = 0;
    const startTime = this.ctx.currentTime;

    for (const note of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, startTime + offset);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0, startTime + offset);
      env.gain.linearRampToValueAtTime(note.gain, startTime + offset + 0.02);
      env.gain.setValueAtTime(note.gain, startTime + offset + note.duration - 0.05);
      env.gain.linearRampToValueAtTime(0, startTime + offset + note.duration);

      osc.connect(env);
      env.connect(this.musicGain);

      osc.start(startTime + offset);
      osc.stop(startTime + offset + note.duration + 0.01);
      this.currentMusic.push(osc);

      offset += note.duration;
    }

    // Loop by scheduling the next iteration
    if (loop) {
      const totalDuration = offset * 1000; // ms
      this.musicTimeout = setTimeout(() => {
        // Clean up old oscillators
        this.currentMusic = [];
        this.loopMusic(notes, true);
      }, totalDuration - 50); // slight overlap to avoid gap
    }
  }
}
