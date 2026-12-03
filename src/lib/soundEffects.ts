import { gameConfig } from '../config/gameConfig';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private slapBuffer: AudioBuffer | null = null;
  private slapFetchStarted = false;
  private activeSlapSource: AudioBufferSourceNode | null = null;
  private fallbackSlapAudio: HTMLAudioElement | null = null;

  private gameOverBuffer: AudioBuffer | null = null;
  private gameOverFetchStarted = false;
  private activeGameOverSource: AudioBufferSourceNode | null = null;
  private fallbackGameOverAudio: HTMLAudioElement | null = null;

  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopSlap();
      this.stopGameOver();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Call inside a user gesture handler to satisfy browser autoplay restrictions
   * and preload both slap and end-of-game audio tracks.
   */
  unlock(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    this.preloadAudioClip(
      gameConfig.SLAP_SOUND,
      'slap',
      0.85
    );
    this.preloadAudioClip(
      gameConfig.GAME_OVER_SOUND,
      'gameover',
      0.8
    );
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private preloadAudioClip(
    src: string,
    kind: 'slap' | 'gameover',
    volume: number
  ): void {
    if (typeof window === 'undefined' || !src) return;

    if (kind === 'slap') {
      if (!this.fallbackSlapAudio) {
        const audio = new Audio(src);
        audio.preload = 'auto';
        audio.volume = volume;
        this.fallbackSlapAudio = audio;
      }
      if (this.slapFetchStarted || this.slapBuffer) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.slapFetchStarted = true;
      void fetch(src)
        .then((res) => {
          if (!res.ok) throw new Error('Failed to load slap audio');
          return res.arrayBuffer();
        })
        .then((arr) => ctx.decodeAudioData(arr))
        .then((decoded) => {
          this.slapBuffer = decoded;
        })
        .catch(() => {
          this.slapFetchStarted = false;
        });
      return;
    }

    if (!this.fallbackGameOverAudio) {
      const audio = new Audio(src);
      audio.preload = 'auto';
      audio.volume = volume;
      this.fallbackGameOverAudio = audio;
    }
    if (this.gameOverFetchStarted || this.gameOverBuffer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.gameOverFetchStarted = true;
    void fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load game over audio');
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.gameOverBuffer = decoded;
      })
      .catch(() => {
        this.gameOverFetchStarted = false;
      });
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  playCountdownTick(isGo = false): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = isGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 784 : 523.25, now);
    if (isGo) {
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.14);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(isGo ? 0.14 : 0.1, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.24 : 0.14));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isGo ? 0.25 : 0.15));
  }

  stopSlap(): void {
    if (this.activeSlapSource) {
      try {
        this.activeSlapSource.stop();
        this.activeSlapSource.disconnect();
      } catch {
        // Already stopped
      }
      this.activeSlapSource = null;
    }
    if (this.fallbackSlapAudio) {
      try {
        this.fallbackSlapAudio.pause();
        this.fallbackSlapAudio.currentTime = 0;
      } catch {
        // Ignore audio reset errors
      }
    }
  }

  playBlastHit(combo = 1): void {
    if (!this.enabled) return;

    // Cut off any currently playing slap audio immediately so each slap restarts from 0
    this.stopSlap();

    const ctx = this.ensureContext();
    if (ctx && this.slapBuffer) {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const source = ctx.createBufferSource();
      source.buffer = this.slapBuffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.85, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        if (this.activeSlapSource === source) {
          this.activeSlapSource = null;
        }
      };
      this.activeSlapSource = source;
      source.start(0);
      return;
    }

    if (typeof window !== 'undefined' && gameConfig.SLAP_SOUND) {
      if (!this.fallbackSlapAudio) {
        this.fallbackSlapAudio = new Audio(gameConfig.SLAP_SOUND);
        this.fallbackSlapAudio.volume = 0.85;
      }
      this.fallbackSlapAudio.currentTime = 0;
      void this.fallbackSlapAudio.play().catch(() => {
        this.playSynthSlapFallback(combo);
      });
      return;
    }

    this.playSynthSlapFallback(combo);
  }

  private playSynthSlapFallback(combo = 1): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const comboStep = Math.min(combo - 1, 14);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1750 + comboStep * 40, now);
    bandpass.Q.setValueAtTime(0.95, now);

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(520, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.28, now + 0.003);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    noise.connect(bandpass);
    bandpass.connect(highpass);
    highpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.085);
  }

  playLevelUp(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  stopGameOver(): void {
    if (this.activeGameOverSource) {
      try {
        this.activeGameOverSource.stop();
        this.activeGameOverSource.disconnect();
      } catch {
        // Already stopped
      }
      this.activeGameOverSource = null;
    }
    if (this.fallbackGameOverAudio) {
      try {
        this.fallbackGameOverAudio.pause();
        this.fallbackGameOverAudio.currentTime = 0;
      } catch {
        // Ignore audio reset errors
      }
    }
  }

  playGameOver(): void {
    if (!this.enabled) return;
    this.stopSlap();
    this.stopGameOver();

    const ctx = this.ensureContext();
    if (ctx && this.gameOverBuffer) {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const source = ctx.createBufferSource();
      source.buffer = this.gameOverBuffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.8, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        if (this.activeGameOverSource === source) {
          this.activeGameOverSource = null;
        }
      };
      this.activeGameOverSource = source;
      source.start(0);
      return;
    }

    if (typeof window !== 'undefined' && gameConfig.GAME_OVER_SOUND) {
      if (!this.fallbackGameOverAudio) {
        this.fallbackGameOverAudio = new Audio(gameConfig.GAME_OVER_SOUND);
        this.fallbackGameOverAudio.volume = 0.75;
      }
      this.fallbackGameOverAudio.currentTime = 0;
      void this.fallbackGameOverAudio.play().catch(() => {
        this.playSynthGameOverFallback();
      });
      return;
    }

    this.playSynthGameOverFallback();
  }

  private playSynthGameOverFallback(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const duration = idx === notes.length - 1 ? 0.36 : 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.13, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    });
  }
}

export const soundEngine = new SoundEngine();
