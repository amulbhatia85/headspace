import type { Sound } from './engine';

export class GameAudio {
  enabled = true;
  private context: AudioContext | null = null;
  private noiseData: AudioBuffer | null = null;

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
    // Filtered noise gives impacts, whooshes and the crowd their texture.
    const noise = (delay: number, duration: number, volume: number, from: number, to: number, attack = 0.005) => {
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer(ctx);
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.8;
      filter.frequency.setValueAtTime(from, now + delay);
      filter.frequency.exponentialRampToValueAtTime(to, now + delay + duration);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now + delay);
      gain.gain.linearRampToValueAtTime(volume, now + delay + attack);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now + delay, Math.random());
      source.stop(now + delay + duration + 0.03);
    };
    const cheer = (volume: number, duration: number) => {
      noise(0.05, duration, volume, 700, 1150, 0.16);
      noise(0.12, duration * 0.8, volume * 0.7, 1500, 1000, 0.2);
    };
    switch (sound) {
      case 'smash':
        note(210, 48, 0, 0.2, 0.3, 'sine');
        noise(0, 0.12, 0.28, 2400, 500);
        cheer(0.05, 0.6);
        break;
      case 'perfect':
        note(240, 40, 0, 0.3, 0.36, 'sine');
        noise(0, 0.17, 0.36, 3600, 400);
        note(1175, 1175, 0.03, 0.28, 0.05, 'triangle');
        note(1760, 1760, 0.08, 0.34, 0.04, 'triangle');
        cheer(0.11, 1.1);
        break;
      case 'set': note(260, 520, 0, 0.15, 0.13, 'sine'); break;
      case 'dash': noise(0, 0.2, 0.15, 500, 1900, 0.03); break;
      case 'save':
        note(290, 130, 0, 0.16, 0.22, 'sine');
        note(587, 880, 0.04, 0.16, 0.05, 'triangle');
        cheer(0.09, 0.9);
        break;
      case 'fault':
        note(190, 150, 0, 0.16, 0.09, 'square');
        note(150, 110, 0.15, 0.24, 0.09, 'square');
        break;
      case 'head':
        note(310, 155, 0, 0.13, 0.19, 'sine');
        note(720, 400, 0, 0.045, 0.035, 'triangle');
        break;
      case 'wall': note(165, 68, 0, 0.09, 0.13, 'triangle'); break;
      case 'jump': note(150, 330, 0, 0.12, 0.045, 'sine'); break;
      case 'count': note(440, 440, 0, 0.07, 0.045, 'sine'); break;
      case 'point':
        [392, 494, 587].forEach((frequency, i) => note(frequency, frequency, i * 0.075, 0.18, 0.075, 'triangle'));
        cheer(0.08, 1.1);
        break;
      case 'win':
        [392, 494, 587, 784, 659, 784].forEach((frequency, i) => note(frequency, frequency, i * 0.12, i === 5 ? 0.5 : 0.2, 0.075, 'triangle'));
        cheer(0.13, 2.4);
        break;
      case 'lose':
        [440, 392, 330].forEach((frequency, i) => note(frequency, frequency, i * 0.15, 0.3, 0.055, 'triangle'));
        break;
    }
  }

  private noiseBuffer(ctx: AudioContext) {
    if (!this.noiseData) {
      this.noiseData = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const samples = this.noiseData.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    return this.noiseData;
  }

  dispose() {
    this.noiseData = null;
    if (this.context) void this.context.close().catch(() => {});
    this.context = null;
  }
}