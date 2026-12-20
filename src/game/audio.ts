import type { Sound } from './engine';

export class GameAudio {
  enabled = true;
  private context: AudioContext | null = null;

  unlock() {
    if (!this.enabled) return;
    try {
      this.context ??= new AudioContext();
      if (this.context.state === 'suspended') void this.context.resume().catch(() => {});
    } catch { /* Audio is optional when a browser blocks Web Audio. */ }
  }

  play(sound: Sound) {
    if (!this.enabled || !this.context || this.context.state !== 'running') return;
    const ctx = this.context;
    const now = ctx.currentTime;
    const note = (frequency: number, end: number, delay: number, duration: number, volume: number, type: OscillatorType = 'sine') => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now + delay);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, end), now + delay + duration);
      gain.gain.setValueAtTime(0, now + delay);
      gain.gain.linearRampToValueAtTime(volume, now + delay + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(now + delay);
      oscillator.stop(now + delay + duration + 0.025);
    };
    switch (sound) {
      case 'head':
        note(310, 155, 0, 0.13, 0.19, 'sine');
        note(720, 400, 0, 0.045, 0.035, 'triangle');
        break;
      case 'wall': note(165, 68, 0, 0.09, 0.13, 'triangle'); break;
      case 'jump': note(150, 330, 0, 0.12, 0.045, 'sine'); break;
      case 'count': note(440, 440, 0, 0.07, 0.045, 'sine'); break;
      case 'point':
        [392, 494, 587].forEach((frequency, i) => note(frequency, frequency, i * 0.075, 0.18, 0.075, 'triangle'));
        break;
      case 'win':
        [392, 494, 587, 784, 659, 784].forEach((frequency, i) => note(frequency, frequency, i * 0.12, i === 5 ? 0.5 : 0.2, 0.075, 'triangle'));
        break;
      case 'lose':
        [440, 392, 330].forEach((frequency, i) => note(frequency, frequency, i * 0.15, 0.3, 0.055, 'triangle'));
        break;
    }
  }

  dispose() {
    if (this.context) void this.context.close().catch(() => {});
    this.context = null;
  }
}