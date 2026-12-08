class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.11,
    delay = 0,
    slideTo?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.playTone(540, 0.055, 'sine', 0.07, 0, 680);
  }

  playJump(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(230 * jitter, 0.14, 'triangle', 0.09, 0, 460 * jitter);
  }

  playCoin(): void {
    const jitter = 0.96 + Math.random() * 0.08;
    this.playTone(880 * jitter, 0.09, 'sine', 0.09, 0);
    this.playTone(1318 * jitter, 0.14, 'sine', 0.08, 0.055);
  }

  playGem(): void {
    this.playTone(987, 0.1, 'triangle', 0.09, 0);
    this.playTone(1318, 0.12, 'triangle', 0.09, 0.05);
    this.playTone(1760, 0.18, 'sine', 0.09, 0.1);
  }

  playHatch(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.16, 'triangle', 0.1, idx * 0.075);
    });
  }

  playLevelUp(): void {
    const notes = [440, 554, 659, 880, 1108];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.11, idx * 0.08);
    });
  }

  playChest(): void {
    this.playTone(392, 0.14, 'triangle', 0.1, 0);
    this.playTone(523, 0.14, 'triangle', 0.1, 0.08);
    this.playTone(784, 0.28, 'sine', 0.11, 0.16);
  }

  playSlash(): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(520 * jitter, 0.08, 'sawtooth', 0.075, 0, 180 * jitter);
  }

  playAbility(): void {
    this.playTone(330, 0.12, 'sawtooth', 0.09, 0, 660);
    this.playTone(880, 0.2, 'triangle', 0.09, 0.05, 440);
  }

  playZombieHit(): void {
    const jitter = 0.9 + Math.random() * 0.2;
    this.playTone(170 * jitter, 0.08, 'square', 0.075, 0, 95);
  }

  playZombieDie(): void {
    this.playTone(260, 0.1, 'sawtooth', 0.08, 0, 110);
    this.playTone(440, 0.14, 'triangle', 0.08, 0.07, 660);
  }

  playHurt(): void {
    this.playTone(150, 0.16, 'sawtooth', 0.1, 0, 75);
  }

  playShieldBlock(): void {
    this.playTone(320, 0.08, 'square', 0.085, 0, 190);
    this.playTone(620, 0.12, 'triangle', 0.075, 0.03, 410);
  }

  playBossSpawn(): void {
    this.playTone(110, 0.38, 'sawtooth', 0.12, 0, 82);
    this.playTone(165, 0.42, 'sawtooth', 0.1, 0.14, 123);
  }

  playWaveClear(): void {
    this.playTone(440, 0.12, 'triangle', 0.09, 0);
    this.playTone(554, 0.14, 'triangle', 0.09, 0.08);
    this.playTone(659, 0.22, 'sine', 0.1, 0.16);
  }

  playVictory(): void {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'triangle', 0.11, idx * 0.09);
    });
  }

  playBowShoot(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(680 * jitter, 0.09, 'triangle', 0.085, 0, 290 * jitter);
  }

  playRifleShoot(): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(210 * jitter, 0.055, 'sawtooth', 0.065, 0, 85);
  }

  playSlingshotLaunch(): void {
    const jitter = 0.95 + Math.random() * 0.1;
    this.playTone(190 * jitter, 0.12, 'triangle', 0.095, 0, 440 * jitter);
  }

  playExplosion(): void {
    this.playTone(115, 0.24, 'sawtooth', 0.12, 0, 42);
    this.playTone(170, 0.16, 'square', 0.075, 0.02, 55);
  }

  playSpikeSnap(): void {
    this.playTone(480, 0.09, 'square', 0.065, 0, 190);
  }

  playDefeat(): void {
    this.playTone(220, 0.2, 'sawtooth', 0.1, 0, 175);
    this.playTone(165, 0.34, 'sawtooth', 0.1, 0.18, 98);
  }
}

export const soundEngine = new SoundEngine();
