import { COURTS, type CourtId } from './courts';
import type { Sound } from './engine';

export class GameAudio {
  enabled = true;
  private context: AudioContext | null = null;
  private noiseData: AudioBuffer | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicCourt: CourtId = 'courtyard';
  private musicOn = false;
  private musicStep = 0;
  private musicNext = 0;
  private tense = false;
  private quiet = true;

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
      case 'charged':
        [523, 784, 1047].forEach((frequency, i) => note(frequency, frequency, i * 0.06, 0.16, 0.06, 'triangle'));
        break;
      case 'fire':
        noise(0, 0.5, 0.2, 300, 1900, 0.12);
        note(90, 260, 0, 0.4, 0.14, 'sawtooth');
        break;
      case 'freeze':
        noise(0, 0.5, 0.16, 5200, 1800, 0.05);
        [1568, 1319, 1047].forEach((frequency, i) => note(frequency, frequency * 0.97, i * 0.08, 0.22, 0.045, 'sine'));
        break;
      case 'frozen':
        noise(0, 0.14, 0.3, 4800, 1400);
        note(1900, 700, 0, 0.18, 0.07, 'triangle');
        break;
      case 'giant': note(90, 360, 0, 0.5, 0.2, 'sine'); note(180, 540, 0.05, 0.42, 0.07, 'triangle'); break;
      case 'curve': note(420, 900, 0, 0.18, 0.08, 'sine'); note(900, 420, 0.17, 0.2, 0.08, 'sine'); break;
      case 'shield': [330, 440, 660].forEach((frequency, i) => note(frequency, frequency, i * 0.05, 0.45, 0.065, 'sine')); break;
      case 'gravity': note(620, 160, 0, 0.7, 0.12, 'sine'); note(310, 80, 0.06, 0.7, 0.08, 'triangle'); break;
      case 'dodge': note(440, 880, 0, 0.14, 0.08, 'triangle'); cheer(0.06, 0.6); break;
      case 'block': note(330, 990, 0, 0.25, 0.16, 'sine'); cheer(0.09, 0.9); break;
      case 'shatter':
        noise(0, 0.3, 0.3, 6000, 1500);
        [2100, 1700, 1300].forEach((frequency, i) => note(frequency, frequency * 0.7, i * 0.04, 0.16, 0.04, 'triangle'));
        break;
      case 'burn': noise(0, 0.35, 0.26, 2600, 300); note(160, 60, 0, 0.25, 0.2, 'sawtooth'); break;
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

  // Background music: a short loop per court, scheduled slightly ahead.
  setMusic({ on, court, tense, quiet }: { on: boolean; court: CourtId; tense: boolean; quiet: boolean }) {
    this.musicOn = on;
    this.tense = tense;
    this.quiet = quiet;
    if (court !== this.musicCourt) { this.musicCourt = court; this.musicStep = 0; }
    if (on && !this.musicTimer) this.musicTimer = setInterval(() => this.scheduleMusic(), 90);
    if (!on && this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    this.fadeMusic();
  }

  private fadeMusic() {
    if (!this.context || !this.musicGain) return;
    const level = !this.enabled || !this.musicOn ? 0 : this.quiet ? 0.28 : 0.62;
    this.musicGain.gain.setTargetAtTime(level, this.context.currentTime, 0.18);
  }

  private scheduleMusic() {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || !this.enabled || document.hidden) return;
    if (!this.musicGain) {
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0;
      const soften = ctx.createBiquadFilter();
      soften.type = 'lowpass';
      soften.frequency.value = 2600;
      this.musicGain.connect(soften);
      soften.connect(ctx.destination);
      this.fadeMusic();
    }
    const { bpm, roots, minor, lead, drums, arp } = COURTS[this.musicCourt].music;
    const step = 60 / (bpm * (this.tense ? 1.08 : 1)) / 4;
    if (this.musicNext < ctx.currentTime) this.musicNext = ctx.currentTime + 0.06;
    while (this.musicNext < ctx.currentTime + 0.28) {
      const at = this.musicNext;
      const beat = this.musicStep % 16;
      const bar = Math.floor(this.musicStep / 16);
      const root = roots[bar % roots.length];
      if (beat === 0) for (const interval of [12, minor ? 15 : 16, 19]) this.tone(at, root + interval, step * 15, 0.028, 'sine', 0.35);
      if (beat % 8 === 0 || beat === 6 || (this.tense && beat % 4 === 2)) this.tone(at, root - 12, step * 3, 0.13, 'triangle');
      if (beat % 2 === 0 && (bar % 8 < 6 || beat < 8)) this.tone(at, root + 12 + arp[(beat / 2 + bar) % arp.length], step * 2.4, lead === 'sine' || lead === 'triangle' ? 0.05 : 0.017, lead);
      if (bar % 4 === 3 && beat === 10) this.tone(at, root + 24 + arp[bar % arp.length], step * 5, 0.03, 'sine');
      if (drums > 0 && beat % 8 === 0) this.thump(at, drums === 2 ? 0.2 : 0.12);
      if (drums > 0 && beat % 8 === 4) this.hiss(at, 0.06, drums === 2 ? 0.05 : 0.028, 1800);
      if (beat % 4 === 2 || ((drums === 2 || this.tense) && beat % 2 === 0)) this.hiss(at, 0.025, 0.016, 7000);
      this.musicNext += step;
      this.musicStep++;
    }
  }

  private tone(at: number, midi: number, duration: number, volume: number, type: OscillatorType, attack = 0.012) {
    const ctx = this.context!;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + duration);
    oscillator.connect(gain);
    gain.connect(this.musicGain!);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.02);
  }

  private thump(at: number, volume: number) {
    const ctx = this.context!;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.frequency.setValueAtTime(120, at);
    oscillator.frequency.exponentialRampToValueAtTime(44, at + 0.13);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
    oscillator.connect(gain);
    gain.connect(this.musicGain!);
    oscillator.start(at);
    oscillator.stop(at + 0.18);
  }

  private hiss(at: number, duration: number, volume: number, frequency: number) {
    const ctx = this.context!;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain!);
    source.start(at, Math.random());
    source.stop(at + duration + 0.02);
  }

  dispose() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.musicGain = null;
    this.noiseData = null;
    if (this.context) void this.context.close().catch(() => {});
    this.context = null;
  }
}