class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.06,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playMove() {
    this.playTone(360, 0.045, 'triangle', 0.03, 0, 320);
  }

  public playRotate() {
    this.playTone(460, 0.07, 'sine', 0.045, 0, 620);
  }

  public playHold() {
    this.playTone(520, 0.08, 'sine', 0.045, 0, 680);
  }

  public playLock() {
    this.playTone(220, 0.07, 'triangle', 0.045, 0, 170);
  }

  public playHardDrop() {
    this.playTone(290, 0.09, 'triangle', 0.06, 0, 130);
  }

  public playLineClear(count: number) {
    const notes = count >= 4 ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notes.slice(0, Math.min(notes.length, count + 1)).forEach((freq, idx) => {
      this.playTone(freq, 0.16, 'sine', 0.055, idx * 0.045);
    });
  }

  public playLevelUp() {
    [587.33, 739.99, 880, 1174.66].forEach((freq, idx) => {
      this.playTone(freq, 0.15, 'triangle', 0.05, idx * 0.055);
    });
  }

  public playGameOver() {
    [440, 392, 349.23, 293.66].forEach((freq, idx) => {
      this.playTone(freq, 0.22, 'sine', 0.055, idx * 0.1);
    });
  }
}

export const sound = new SoundManager();
