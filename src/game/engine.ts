import { CHARACTER_IDS, CHARACTERS, type CharacterId } from './characters';
import type { CourtId } from './courts';
import { HELMET_IDS, type HelmetChoice } from './helmets';
import { CHARGE, isPowerId, POWER_RULES, POWERS, type PowerId } from './powers';

export type Difficulty = 'chill' | 'rally' | 'ace';
export type MatchMode = 'ai' | 'local' | 'online';
export type Phase = 'ready' | 'countdown' | 'playing' | 'point' | 'paused' | 'over';
export type Side = 0 | 1;
export type Sound = 'head' | 'net' | 'jump' | 'point' | 'win' | 'lose' | 'count'
  | 'smash' | 'perfect' | 'set' | 'dash' | 'save' | 'fault'
  | 'charged' | 'frozen' | 'dodge' | 'shatter' | 'block' | 'burn' | PowerId;
export type HitKind = 'head' | 'smash' | 'perfect' | 'set' | 'save';

export const PHYSICS = {
  height: 520,
  floor: 438,
  gravity: 880,
  headRadius: 29,
  ballRadius: 16,
  standingY: 389,
  netTop: 322,
  netWidth: 16,
  speed: 325,
  acceleration: 2300,
  jump: 445,
  maxBallSpeed: 920,
  step: 1 / 240,
  sideNet: 5,
  maxTouches: 3,
  smashWindow: 0.28,
  perfectWindow: 0.1,
  smashLock: 0.45,
  smashSpeed: 700,
  perfectSpeed: 860,
  setWindow: 0.45,
  dashSpeed: 760,
  dashTime: 0.17,
  dashCooldown: 0.9,
} as const;

export const LESSONS = 6;

const LEVELS = {
  chill: { reaction: 0.27, error: 62, anticipation: 0.11, jumpChance: 0.52, smash: 0.12, set: 0, dash: 0.08, power: 0.12, dodge: 0.2 },
  rally: { reaction: 0.13, error: 27, anticipation: 0.18, jumpChance: 0.86, smash: 0.34, set: 0.1, dash: 0.35, power: 0.35, dodge: 0.5 },
  ace: { reaction: 0.065, error: 7, anticipation: 0.24, jumpChance: 0.98, smash: 0.62, set: 0.22, dash: 0.75, power: 0.7, dodge: 0.85 },
};

// Phones play on a narrower court. Both online players must share one width.
export const COURT_WIDTHS = { compact: 800, full: 1200 } as const;

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  // Horizontal force applied once the ball is over the target side.
  curve?: number;
  // The half where low gravity is active.
  float?: Side | null;
  // A hit that breaks shields and giants until someone touches the ball.
  mark?: 'perfect' | 'fire' | null;
}

export interface Player {
  side: Side;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  hitCooldown: number;
  squash: number;
  // Seconds left on each armed move or cooldown.
  smash: number;
  smashLock: number;
  set: number;
  dash: number;
  dashDirection: number;
  dashCooldown: number;
  meter: number;
  armed: number;
  giant: number;
  shield: number;
  frozen: number;
  stun: number;
}

export interface Ring { x: number; y: number; life: number; maxLife: number; size: number; color: string }
export interface Popup { x: number; y: number; life: number; text: string; color: string; big: boolean }

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rotation: number;
  confetti: boolean;
}

export interface Snapshot {
  phase: Phase;
  mode: MatchMode;
  score: [number, number];
  difficulty: Difficulty;
  rally: number;
  bestRally: number;
  seconds: number;
  countdown: number;
  winner: Side | null;
  pointWinner: Side | null;
  server: Side;
  fault: boolean;
  matchPoint: Side | null;
  practice: number | null;
  practiceDone: boolean;
  powersOn: boolean;
  powers: [PowerId, PowerId];
  meters: [number, number];
  characters: [CharacterId, CharacterId];
  helmets: [HelmetChoice, HelmetChoice];
  court: CourtId;
}

export interface MatchResult {
  mode: MatchMode;
  winner: Side;
  score: [number, number];
  difficulty: Difficulty;
  bestRally: number;
  seconds: number;
  won: boolean;
}

export interface RemotePlayerState {
  x: number; y: number; vx: number; vy: number; grounded: boolean; squash: number;
  smash: number; set: number; dash: number; dashCooldown: number;
  meter: number; armed: number; giant: number; shield: number; frozen: number; stun: number;
}

export interface RemoteState {
  width: number;
  phase: Phase;
  score: [number, number];
  server: Side;
  winner: Side | null;
  pointWinner: Side | null;
  rally: number;
  bestRally: number;
  seconds: number;
  countdown: number;
  feedback: string;
  feedbackLife: number;
  touches: number;
  touchSide: Side | null;
  fault: boolean;
  powersOn: boolean;
  powers: [PowerId, PowerId];
  characters: [CharacterId, CharacterId];
  helmets: [HelmetChoice, HelmetChoice];
  court: CourtId;
  floating: number;
  floatSide: Side;
  wave: { x: number; side: Side } | null;
  ball: { x: number; y: number; vx: number; vy: number; angle: number; spin: number; curve: number; mark: 'perfect' | 'fire' | null };
  players: [RemotePlayerState, RemotePlayerState];
}

export interface Controls {
  left: boolean;
  right: boolean;
  jump: boolean;
}

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const approach = (value: number, target: number, amount: number) =>
  value < target ? Math.min(target, value + amount) : Math.max(target, value - amount);

// Prediction and live play share this exact integrator and collision solver.
// At 240 Hz, even the fastest ball moves less than 4 pixels per step.
export function integrateBall(ball: Ball, width: number, dt: number, impact?: (x: number, y: number) => void) {
  ball.vy += ballGravity(ball, width) * dt;
  const heading = Math.sign(ball.vx);
  if ((ball.curve || ball.mark === 'fire') && (ball.x - width / 2) * heading > 26) {
    // Past the net, a fire ball dives. A curve ball brakes and drops, or
    // lifts and runs deep, but never comes back.
    if (ball.mark === 'fire') ball.vy += POWER_RULES.fireDive * dt;
    if (ball.curve) {
      const short = ball.curve * heading < 0;
      ball.vy += (short ? POWER_RULES.curveDrop : -POWER_RULES.curveLift) * dt;
      if (short && ball.vx * heading > 60) ball.vx += ball.curve * dt;
    }
  }
  ball.vx *= Math.exp(-0.018 * dt);
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > PHYSICS.maxBallSpeed) {
    ball.vx *= PHYSICS.maxBallSpeed / speed;
    ball.vy *= PHYSICS.maxBallSpeed / speed;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.angle += ball.spin * dt;

  const r = PHYSICS.ballRadius;
  if (ball.x < r + PHYSICS.sideNet) {
    ball.x = r + PHYSICS.sideNet;
    // A deep curve ball dies against the back glass.
    ball.vx = Math.abs(ball.vx) * (ball.curve ? 0.15 : 0.82);
    ball.curve = 0;
    impact?.(ball.x - r, ball.y);
  } else if (ball.x > width - r - PHYSICS.sideNet) {
    ball.x = width - r - PHYSICS.sideNet;
    ball.vx = -Math.abs(ball.vx) * (ball.curve ? 0.15 : 0.82);
    ball.curve = 0;
    impact?.(ball.x + r, ball.y);
  }
  if (ball.y < r + 8) {
    ball.y = r + 8;
    ball.vy = Math.abs(ball.vy) * 0.72;
  }

  const left = width / 2 - PHYSICS.netWidth / 2;
  const right = width / 2 + PHYSICS.netWidth / 2;
  const closestX = clamp(ball.x, left, right);
  const closestY = clamp(ball.y, PHYSICS.netTop, PHYSICS.floor + 20);
  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  const distance = Math.hypot(dx, dy);
  if (distance >= r) return;

  let nx: number;
  let ny: number;
  let penetration: number;
  if (distance > 0.0001) {
    nx = dx / distance;
    ny = dy / distance;
    penetration = r - distance;
  } else {
    const faces = [
      { depth: ball.x - left, nx: -1, ny: 0 },
      { depth: right - ball.x, nx: 1, ny: 0 },
      { depth: ball.y - PHYSICS.netTop, nx: 0, ny: -1 },
    ].sort((a, b) => a.depth - b.depth);
    nx = faces[0].nx;
    ny = faces[0].ny;
    penetration = r + faces[0].depth;
  }
  ball.x += nx * (penetration + 0.01);
  ball.y += ny * (penetration + 0.01);
  const normalVelocity = ball.vx * nx + ball.vy * ny;
  if (normalVelocity < 0) {
    ball.vx -= 1.79 * normalVelocity * nx;
    ball.vy -= 1.79 * normalVelocity * ny;
    const tangent = ball.vx * -ny + ball.vy * nx;
    ball.vx -= tangent * -ny * 0.025;
    ball.vy -= tangent * nx * 0.025;
    ball.spin += tangent * 0.012;
    impact?.(closestX, closestY);
  }
}

// In low gravity the ball hangs as it falls, but leaves at its usual pace.
export function ballGravity(ball: Ball, width: number) {
  const side = ball.x < width / 2 ? 0 : 1;
  return PHYSICS.gravity * (ball.float === side && ball.vy > 0 ? POWER_RULES.gravityScale : 1);
}

export function predictLanding(ball: Ball, width: number) {
  const forecast = { ...ball };
  const contactY = PHYSICS.standingY - PHYSICS.headRadius - PHYSICS.ballRadius;
  for (let time = 0; time < 2.5; time += 1 / 120) {
    integrateBall(forecast, width, 1 / 120);
    if (forecast.vy > 0 && forecast.y >= contactY) return { x: forecast.x, time };
  }
  return { x: forecast.x, time: 2.5 };
}

export class GameEngine {
  width: number;
  readonly homeWidth: number;
  phase: Phase = 'ready';
  mode: MatchMode;
  replication = false;
  onlineSide: Side = 0;
  playerNames: [string, string] = ['Player 1', 'Player 2'];
  difficulty: Difficulty;
  score: [number, number] = [0, 0];
  players: [Player, Player];
  ball: Ball;
  controls: Controls = { left: false, right: false, jump: false };
  secondControls: Controls = { left: false, right: false, jump: false };
  particles: Particle[] = [];
  trail: { x: number; y: number }[] = [];
  rings: Ring[] = [];
  popups: Popup[] = [];
  crowd = 0;
  // Consecutive touches by one side. A fourth is a fault.
  touches = 0;
  touchSide: Side | null = null;
  fault = false;
  timeScale = 1;
  // Off means Classic: the same game without a power meter.
  powersOn = false;
  powers: [PowerId, PowerId] = ['fire', 'freeze'];
  // Appearance only: neither changes the physics.
  characters: [CharacterId, CharacterId] = ['milo', 'bolt'];
  helmets: [HelmetChoice, HelmetChoice] = ['none', 'none'];
  court: CourtId = 'courtyard';
  floating = 0;
  floatSide: Side = 0;
  wave: { x: number; side: Side } | null = null;
  practice: { lesson: number; done: number; wait: number; spawnX: number } | null = null;
  rally = 0;
  bestRally = 0;
  seconds = 0;
  visualTime = 0;
  shake = 0;
  winner: Side | null = null;
  pointWinner: Side | null = null;
  server: Side = 0;
  feedback = '';
  feedbackLife = 0;
  onChange?: (snapshot: Snapshot) => void;
  onSound?: (sound: Sound, x?: number, y?: number) => void;
  onFinish?: (result: MatchResult) => void;
  onPracticeDone?: (completed: boolean) => void;

  private accumulator = 0;
  private phaseClock = 0;
  private previousPhase: Phase = 'playing';
  private aiClock = 0;
  private aiDirection = 0;
  private aiJumpTime = 0;
  private aiSmashLead = 0;
  private aiDodged = false;
  private freeze = 0;
  private actionBuffers: [number, number] = [0, 0];
  private trailClock = 0;
  private netCooldown = 0;
  private lastSecond = 0;
  private lastCount = 0;
  private remoteState: RemoteState | null = null;
  private jumpBuffers: [number, number] = [0, 0];

  private netImpact = (x: number, y: number) => {
    if (this.netCooldown > 0) return;
    this.netCooldown = 0.08;
    this.impact('net', x, y);
    this.onSound?.('net');
  };

  constructor(width = 1200, difficulty: Difficulty = 'rally', mode: MatchMode = 'ai') {
    this.width = width;
    this.homeWidth = width;
    this.difficulty = difficulty;
    this.mode = mode;
    this.players = [this.makePlayer(0), this.makePlayer(1)];
    this.ball = { x: width * (width < 1000 ? 0.15 : 0.335), y: 189, vx: 0, vy: 0, angle: -0.2, spin: 0 };
  }

  private makePlayer(side: Side): Player {
    return {
      side, x: this.width * (side === 0 ? 0.235 : 0.765), y: PHYSICS.standingY,
      vx: 0, vy: 0, grounded: true, hitCooldown: 0, squash: 0,
      smash: 0, smashLock: 0, set: 0, dash: 0, dashDirection: 0, dashCooldown: 0,
      meter: 0, armed: 0, giant: 0, shield: 0, frozen: 0, stun: 0,
    };
  }

  get snapshot(): Snapshot {
    return {
      phase: this.phase, mode: this.mode, score: [...this.score], difficulty: this.difficulty,
      rally: this.rally, bestRally: this.bestRally, seconds: Math.floor(this.seconds),
      countdown: this.replication && this.remoteState ? this.remoteState.countdown : Math.max(1, Math.ceil(this.phaseClock / 0.5)),
      winner: this.winner, pointWinner: this.pointWinner, server: this.server,
      fault: this.fault, matchPoint: this.matchPoint,
      practice: this.practice?.lesson ?? null, practiceDone: (this.practice?.done ?? 0) > 0,
      powersOn: this.powersActive, powers: [this.powerOf(0), this.powerOf(1)],
      meters: [Math.round(this.players[0].meter), Math.round(this.players[1].meter)],
      characters: [...this.characters], helmets: [...this.helmets], court: this.court,
    };
  }

  get powersActive() { return this.practice ? this.practice.lesson === 5 : this.powersOn; }

  powerOf(side: Side): PowerId { return this.practice ? 'fire' : this.powers[side]; }

  headRadius(player: Player) { return PHYSICS.headRadius * (player.giant > 0 ? POWER_RULES.giantScale : 1); }

  // The side that wins the match with its next point, if there is one.
  get matchPoint(): Side | null {
    if (this.practice || this.winner !== null) return null;
    for (const side of [0, 1] as const) {
      if (this.score[side] >= 10 && this.score[side] > this.score[side === 0 ? 1 : 0]) return side;
    }
    return null;
  }

  private emit() { this.onChange?.(this.snapshot); }

  setDifficulty(difficulty: Difficulty) {
    this.difficulty = difficulty;
    this.aiClock = 0;
    this.emit();
  }

  // Online hosts pass the shared court width. Every other match uses this device's own.
  start(mode: MatchMode = this.mode, width = this.homeWidth) {
    this.mode = mode;
    this.width = width;
    this.practice = null;
    this.clearEffects();
    this.score = [0, 0];
    this.rally = 0;
    this.bestRally = 0;
    this.seconds = 0;
    this.lastSecond = 0;
    this.winner = null;
    this.pointWinner = null;
    this.server = 0;
    this.feedback = '';
    this.feedbackLife = 0;
    this.clearControls();
    for (const player of this.players) { player.meter = 0; player.armed = 0; }
    if (mode === 'ai') this.pickRival();
    this.prepareServe();
    this.phase = 'countdown';
    this.phaseClock = 1.5;
    this.lastCount = 3;
    this.accumulator = 0;
    this.onSound?.('count');
    this.emit();
  }

  // A new opponent each match, bringing their signature power.
  private pickRival() {
    const others = CHARACTER_IDS.filter((id) => id !== this.characters[0]);
    const rival = others[Math.floor(Math.random() * others.length)];
    this.characters[1] = rival;
    this.powers[1] = CHARACTERS[rival].power;
    // Most rivals turn up in a helmet, but never the one you are wearing.
    const spare = HELMET_IDS.filter((id) => id !== this.helmets[0]);
    this.helmets[1] = Math.random() < 0.65 ? spare[Math.floor(Math.random() * spare.length)] : 'none';
  }

  setLook(look: { characters?: [CharacterId, CharacterId]; helmets?: [HelmetChoice, HelmetChoice]; court?: CourtId }) {
    if (look.characters) this.characters = [...look.characters];
    if (look.helmets) this.helmets = [...look.helmets];
    if (look.court) this.court = look.court;
    this.emit();
  }

  private clearEffects() {
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.crowd = 0;
    this.shake = 0;
    this.freeze = 0;
    this.timeScale = 1;
  }

  // A short, unscored lesson on the real court with the real physics.
  startPractice() {
    this.start('ai');
    this.phase = 'playing';
    this.setupLesson(0);
  }

  private setupLesson(lesson: number) {
    const player = this.players[0];
    const spawns = [0.4, 0.27, 0.27, 0.3, 0.4, 0.27];
    const spawnX = this.width * spawns[lesson];
    if (lesson === 0 || lesson === 4) {
      Object.assign(player, this.makePlayer(0), { x: lesson === 0 ? this.width * 0.16 : spawnX - Math.min(270, this.width * 0.29) });
    }
    for (const each of this.players) Object.assign(each, { armed: 0, meter: 0 });
    if (lesson === 5) player.meter = 100;
    this.practice = { lesson, done: 0, wait: lesson === 0 ? Infinity : 0.9, spawnX };
    this.ball = { x: spawnX, y: lesson === 3 ? 90 : lesson === 4 ? 205 : 165, vx: 0, vy: 0, angle: 0, spin: 1 };
    this.trail = [];
    this.touches = 0;
    this.touchSide = null;
    this.emit();
  }

  endPractice(completed = false) {
    if (!this.practice) return;
    this.practice = null;
    this.clearEffects();
    for (const player of this.players) { player.meter = 0; player.armed = 0; }
    this.prepareServe();
    this.clearControls();
    this.phase = 'ready';
    this.emit();
    this.onPracticeDone?.(completed);
  }

  private completeLesson(lesson: number) {
    if (!this.practice || this.practice.lesson !== lesson || this.practice.done > 0) return;
    this.practice.done = 1.2;
    this.crowd = 1;
    this.onSound?.('point');
    this.emit();
  }

  private stepPractice(dt: number) {
    const practice = this.practice!;
    if (practice.done > 0) {
      practice.done -= dt;
      if (practice.done <= 0) {
        if (practice.lesson + 1 < LESSONS) this.setupLesson(practice.lesson + 1);
        else this.endPractice(true);
        return;
      }
    } else if (practice.lesson === 0 && Math.abs(this.players[0].x - practice.spawnX) < 22) {
      practice.wait = 0;
      this.completeLesson(0);
    }
    practice.wait -= dt;
  }

  private prepareServe() {
    // Charge carries over between points. A power that was armed but never
    // used is mostly refunded.
    const meters = this.players.map((player) => Math.min(100, player.meter + (player.armed > 0 ? POWER_RULES.refund : 0)));
    this.players = [this.makePlayer(0), this.makePlayer(1)];
    this.players.forEach((player, side) => { player.meter = meters[side]; });
    this.floating = 0;
    this.wave = null;
    this.aiDodged = false;
    this.ball = {
      x: this.players[this.server].x, y: 166,
      vx: this.server === 0 ? 22 : -22, vy: 0, angle: 0, spin: 1.5,
    };
    this.trail = [];
    this.rally = 0;
    this.aiClock = 0;
    this.aiDirection = 0;
    this.aiJumpTime = 0;
    this.aiSmashLead = 0;
    this.touches = 0;
    this.touchSide = null;
    this.fault = false;
  }

  clearControls() {
    this.controls = { left: false, right: false, jump: false };
    this.secondControls = { left: false, right: false, jump: false };
    this.jumpBuffers = [0, 0];
    this.actionBuffers = [0, 0];
  }

  queueJump(side: Side = 0) {
    this.jumpBuffers[side] = 0.14;
    this.struggle(side);
  }

  // Tapping any move while frozen cracks the ice sooner.
  private struggle(side: Side) {
    const player = this.players[side];
    if (player.frozen > 0) player.frozen = Math.max(0.01, player.frozen - POWER_RULES.thaw);
  }

  // One button, three moves: smash in the air, dash while running, set while still.
  queueAction(side: Side = 0) {
    this.actionBuffers[side] = 0.1;
    this.struggle(side);
  }

  usePower(side: Side = 0) {
    const player = this.players[side];
    if (this.phase !== 'playing' || !this.powersActive || player.meter < 100 || player.frozen > 0) return false;
    const power = this.powerOf(side);
    player.meter = 0;
    switch (power) {
      case 'fire':
      case 'curve': player.armed = POWER_RULES.armedTime; break;
      case 'freeze': this.wave = { x: player.x, side }; this.aiDodged = false; break;
      case 'giant': player.giant = POWER_RULES.giantTime; break;
      case 'shield': player.shield = POWER_RULES.shieldTime; break;
      case 'gravity': this.floating = POWER_RULES.gravityTime; this.floatSide = side; break;
    }
    this.impact(power, player.x, player.y, side);
    this.onSound?.(power, player.x, player.y);
    this.emit();
    return true;
  }

  private charge(side: Side, amount: number) {
    const player = this.players[side];
    if (!this.powersActive || this.practice || player.meter >= 100) return;
    if (player.armed > 0 || player.giant > 0 || player.shield > 0 || (this.floating > 0 && this.floatSide === side)) return;
    player.meter = Math.min(100, player.meter + amount);
    if (player.meter >= 100) this.onSound?.('charged', player.x, player.y);
  }

  private stepPowers(dt: number) {
    for (const player of this.players) {
      player.giant = Math.max(0, player.giant - dt);
      player.shield = Math.max(0, player.shield - dt);
      player.frozen = Math.max(0, player.frozen - dt);
      player.stun = Math.max(0, player.stun - dt);
      if (player.armed > 0) {
        player.armed = Math.max(0, player.armed - dt);
        if (player.armed === 0) { player.meter = this.practice ? 100 : POWER_RULES.refund; this.emit(); }
      }
    }
    this.floating = Math.max(0, this.floating - dt);
    this.ball.float = this.floating > 0 ? this.floatSide : null;
    if (!this.wave) return;
    const { side } = this.wave;
    const target = this.players[side === 0 ? 1 : 0];
    const direction = side === 0 ? 1 : -1;
    const before = this.wave.x;
    this.wave.x += direction * POWER_RULES.waveSpeed * dt;
    if ((before - target.x) * direction < 0 && (this.wave.x - target.x) * direction >= 0) {
      const caught = target.y > PHYSICS.standingY - 26;
      if (caught) { target.frozen = POWER_RULES.frozenTime; target.dash = 0; }
      this.impact(caught ? 'frozen' : 'dodge', target.x, target.y, target.side);
      this.onSound?.(caught ? 'frozen' : 'dodge', target.x, target.y);
      if (caught) this.wave = null;
    } else if (this.wave.x < 0 || this.wave.x > this.width) this.wave = null;
  }

  pause() {
    if (!['playing', 'countdown', 'point'].includes(this.phase)) return;
    this.previousPhase = this.phase;
    this.phase = 'paused';
    this.clearControls();
    this.emit();
  }

  resume() {
    if (this.phase !== 'paused') return;
    this.phase = this.previousPhase;
    this.accumulator = 0;
    this.emit();
  }

  togglePause() { this.phase === 'paused' ? this.resume() : this.pause(); }

  tick(dt: number) {
    const safeDt = clamp(dt, 0, 0.05);
    this.visualTime += safeDt;
    if (this.replication) {
      this.updateEffects(safeDt);
      if (this.remoteState) this.interpolateRemote(safeDt);
      return;
    }
    if (this.phase === 'paused') return;
    const scale = this.practice ? 0.8 : this.isLastChance() ? 0.35 : 1;
    this.timeScale += (scale - this.timeScale) * Math.min(1, safeDt * 14);
    this.accumulator += safeDt * this.timeScale;
    while (this.accumulator >= PHYSICS.step) {
      this.step(PHYSICS.step);
      this.accumulator -= PHYSICS.step;
    }
  }

  // Match point, and the ball has dropped below the defender's head.
  private isLastChance() {
    const { x, y, vy } = this.ball;
    if (this.phase !== 'playing' || vy <= 0 || y < 352) return false;
    return this.matchPoint === (x < this.width / 2 ? 1 : 0);
  }

  private step(dt: number) {
    this.updateEffects(dt);
    if (this.phase === 'ready' || this.phase === 'over') return;
    if (this.phase === 'countdown') {
      this.phaseClock -= dt;
      const count = Math.max(1, Math.ceil(this.phaseClock / 0.5));
      if (count !== this.lastCount) {
        this.lastCount = count;
        this.onSound?.('count');
        this.emit();
      }
      if (this.phaseClock <= 0) {
        this.phase = 'playing';
        this.feedback = 'MAKE SOME AIRTIME';
        this.feedbackLife = 1;
        this.emit();
      }
      return;
    }
    if (this.phase === 'point') {
      this.phaseClock -= dt;
      if (this.phaseClock <= 0) {
        if (this.winner !== null) {
          this.phase = 'over';
          this.onSound?.(this.mode !== 'ai' || this.winner === 0 ? 'win' : 'lose');
          if (this.mode !== 'ai' || this.winner === 0) this.celebrate();
          this.onFinish?.({
            mode: this.mode, winner: this.winner,
            score: [...this.score], difficulty: this.difficulty,
            bestRally: this.bestRally, seconds: Math.round(this.seconds), won: this.winner === 0,
          });
        } else {
          this.prepareServe();
          this.phase = 'countdown';
          this.phaseClock = 1;
          this.lastCount = 2;
        }
        this.emit();
      }
      return;
    }

    // Hit-stop: hold the court still for a moment so a big hit lands.
    if (this.freeze > 0) { this.freeze -= dt; return; }
    if (this.practice) {
      this.stepPractice(dt);
      if (!this.practice) return;
    } else this.seconds += dt;
    if (Math.floor(this.seconds) !== this.lastSecond) {
      this.lastSecond = Math.floor(this.seconds);
      this.emit();
    }
    this.stepPowers(dt);
    this.moveControlledPlayer(0, this.controls, dt);
    if (this.mode !== 'ai') {
      this.moveControlledPlayer(1, this.secondControls, dt);
    } else if (this.practice) {
      this.movePlayer(this.players[1], 0, false, dt);
    } else {
      this.updateAI(dt);
      this.movePlayer(this.players[1], this.aiDirection, this.aiJumpTime > 0, dt);
    }
    this.netCooldown -= dt;
    if (this.practice && this.practice.wait > 0) return;
    integrateBall(this.ball, this.width, dt, this.netImpact);
    if (this.touchSide !== null && this.touches > 0 && (this.ball.x < this.width / 2) !== (this.touchSide === 0)) {
      this.touches = 0;
      this.emit();
    }
    for (const player of this.players) {
      if (this.practice && player.side === 1) continue;
      this.collideHead(player);
      if (this.phase !== 'playing') return;
    }
    // A moving head can displace the ball into a nearby wall. Re-solve the
    // static contacts without advancing time, including the outside fences.
    integrateBall(this.ball, this.width, 0, this.netImpact);

    this.trailClock += dt;
    if (this.trailClock >= 0.018) {
      this.trailClock = 0;
      this.trail.unshift({ x: this.ball.x, y: this.ball.y });
      if (this.trail.length > 10) this.trail.pop();
    }
    if (this.ball.y + PHYSICS.ballRadius >= PHYSICS.floor) {
      this.ball.y = PHYSICS.floor - PHYSICS.ballRadius;
      if (this.practice) {
        this.burst(this.ball.x, PHYSICS.floor - 6, '#e7bc96', 8, 90);
        if (this.practice.done > 0) { this.practice.wait = Infinity; this.ball.vy = 0; }
        else this.setupLesson(this.practice.lesson);
        return;
      }
      const defender: Side = this.ball.x < this.width / 2 ? 0 : 1;
      const guard = this.players[defender];
      if (guard.shield > 0) {
        const broken = !!this.ball.mark;
        guard.shield = broken ? 0 : Math.max(0, guard.shield - POWER_RULES.shieldCost);
        this.impact(broken ? 'shatter' : 'block', this.ball.x, PHYSICS.floor - 20, defender);
        this.onSound?.(broken ? 'shatter' : 'block', this.ball.x, PHYSICS.floor - 20);
        if (!broken) {
          // Bounce high over the owner's half, with a fresh set of touches.
          this.ball.vy = -620;
          this.ball.vx = clamp((guard.x - this.ball.x) * 0.5, -110, 110);
          this.ball.curve = 0;
          this.touches = 0;
          this.emit();
          return;
        }
      }
      this.awardPoint(defender === 0 ? 1 : 0);
    }
  }

  private moveControlledPlayer(side: Side, controls: Controls, dt: number) {
    const player = this.players[side];
    const wasGrounded = player.grounded;
    this.jumpBuffers[side] = Math.max(0, this.jumpBuffers[side] - dt);
    this.movePlayer(player, Number(controls.right) - Number(controls.left), controls.jump || this.jumpBuffers[side] > 0, dt);
    if (wasGrounded && !player.grounded) this.jumpBuffers[side] = 0;
    if (this.actionBuffers[side] > 0) {
      this.actionBuffers[side] -= dt;
      if (this.act(player, Number(controls.right) - Number(controls.left))) this.actionBuffers[side] = 0;
    }
  }

  // Shared by humans and the AI, so neither has a move the other lacks.
  private act(player: Player, direction: number) {
    if (player.frozen > 0 || player.stun > 0) return false;
    if (!player.grounded) {
      if (player.smashLock > 0) return false;
      player.smash = PHYSICS.smashWindow;
      player.smashLock = PHYSICS.smashLock;
      return true;
    }
    if (direction === 0) {
      player.set = PHYSICS.setWindow;
      return true;
    }
    if (player.dashCooldown > 0) return false;
    player.dash = PHYSICS.dashTime;
    player.dashDirection = Math.sign(direction);
    player.dashCooldown = PHYSICS.dashCooldown;
    this.burst(player.x, PHYSICS.floor, '#f7e8cc', 9, 90);
    this.onSound?.('dash');
    return true;
  }

  // Both humans and the AI use identical movement and contact rules.
  private movePlayer(player: Player, direction: number, jump: boolean, dt: number) {
    player.hitCooldown = Math.max(0, player.hitCooldown - dt);
    const floating = this.floating > 0 && this.floatSide === player.side;
    if (player.stun > 0) { direction = 0; jump = false; }
    if (player.frozen > 0) { direction *= 0.22; jump = false; }
    if (player.giant > 0) direction *= POWER_RULES.giantSpeed;
    if (floating) direction *= POWER_RULES.gravitySpeed;
    player.squash = approach(player.squash, 0, dt * 4);
    player.smash = Math.max(0, player.smash - dt);
    player.smashLock = Math.max(0, player.smashLock - dt);
    player.set = Math.max(0, player.set - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    if (player.dash > 0) {
      player.dash = Math.max(0, player.dash - dt);
      player.vx = player.dash > 0 ? player.dashDirection * PHYSICS.dashSpeed : player.dashDirection * PHYSICS.speed;
    } else player.vx = approach(player.vx, direction * PHYSICS.speed, PHYSICS.acceleration * dt);
    if (jump && player.grounded) {
      player.dash = 0;
      player.vx = clamp(player.vx, -PHYSICS.speed, PHYSICS.speed);
      player.vy = -PHYSICS.jump * (floating ? 1.1 : 1);
      player.grounded = false;
      player.squash = -0.6;
      this.burst(player.x, PHYSICS.floor, '#f7e8cc', 5, 58);
      if (player.side === 0 || this.mode !== 'ai') this.onSound?.('jump');
    }
    player.vy += PHYSICS.gravity * (floating && player.vy < 0 ? POWER_RULES.gravityScale : 1) * dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    const reach = this.headRadius(player);
    const minX = player.side === 0 ? 14 + reach : this.width / 2 + 16 + reach;
    const maxX = player.side === 0 ? this.width / 2 - 16 - reach : this.width - 14 - reach;
    const boundedX = clamp(player.x, minX, maxX);
    if (boundedX !== player.x) player.vx = 0;
    player.x = boundedX;
    if (player.y >= PHYSICS.standingY) {
      if (!player.grounded && player.vy > 150) {
        player.squash = 0.8;
        this.burst(player.x, PHYSICS.floor, '#f7e8cc', 5, 45);
      }
      player.y = PHYSICS.standingY;
      player.vy = 0;
      player.grounded = true;
    }
  }

  private updateAI(dt: number) {
    const bot = this.players[1];
    if (this.wave?.side === 0 && !this.aiDodged && bot.x - this.wave.x < 150) {
      this.aiDodged = true;
      if (Math.random() < LEVELS[this.difficulty].dodge) this.aiJumpTime = 0.12;
    }
    if (!bot.grounded && this.aiSmashLead > 0) {
      const dx = this.ball.x - bot.x;
      const dy = this.ball.y - bot.y;
      const distance = Math.hypot(dx, dy);
      const closing = -((this.ball.vx - bot.vx) * dx + (this.ball.vy - bot.vy) * dy) / Math.max(1, distance);
      if (closing > 0 && distance - 45 < closing * this.aiSmashLead) {
        this.act(bot, 0);
        this.aiSmashLead = 0;
      }
    }
    this.aiClock -= dt;
    this.aiJumpTime = Math.max(0, this.aiJumpTime - dt);
    if (this.aiClock > 0) return;
    const settings = LEVELS[this.difficulty];
    this.aiClock = settings.reaction;
    const player = this.players[1];
    // Only a strong bot reads the bend of a curve ball early.
    const landing = predictLanding(this.difficulty === 'ace' ? this.ball : { ...this.ball, curve: 0 }, this.width);
    const ownSide = landing.x > this.width / 2 + 22;
    const error = (Math.random() - 0.5) * settings.error * 2;
    const target = ownSide
      ? clamp(landing.x + error + 5, this.width / 2 + 48, this.width - 48)
      : this.width * 0.72;
    const delta = target - player.x;
    this.aiDirection = Math.abs(delta) > 12 ? Math.sign(delta) : 0;

    if (this.powersOn && player.meter >= 100 && this.wantsPower(ownSide, landing.time, Math.abs(delta)) && Math.random() < settings.power) this.usePower(1);
    if (player.set > 0) return;
    if (player.grounded && ownSide && this.ball.vy > 0) {
      // Out of running range: spend the dash. Easy ball: set it for a smash.
      if (landing.time < 0.5 && Math.abs(delta) > Math.max(34, PHYSICS.speed * landing.time * 0.85) && Math.random() < settings.dash) {
        this.act(player, Math.sign(delta));
      } else if (landing.time > 0.2 && landing.time < 0.4 && Math.abs(delta) < 26 && this.touches === 0 && Math.random() < settings.set) {
        this.act(player, 0);
        return;
      }
    }

    const futureX = this.ball.x + this.ball.vx * settings.anticipation;
    const close = Math.abs(futureX - player.x) < 65;
    const reachable = this.ball.y > 224 && this.ball.y < 350;
    if (player.grounded && this.ball.x > this.width / 2 && this.ball.vy > -20 && close && reachable && Math.random() < settings.jumpChance) {
      this.aiJumpTime = 0.16;
      this.aiSmashLead = Math.random() < settings.smash ? 0.05 + Math.random() * 0.15 : 0;
    }
  }

  private wantsPower(ownSide: boolean, time: number, gap: number) {
    switch (this.powers[1]) {
      case 'fire':
      case 'curve': return ownSide && time > 0.25;
      case 'freeze': return !ownSide && time < 1 && this.players[0].grounded;
      case 'giant': return ownSide && gap > 40;
      case 'shield': return ownSide && ((gap > 25 && time < 1) || !!this.ball.mark);
      case 'gravity': return ownSide && time > 0.4;
    }
  }

  private collideHead(player: Player) {
    // A smash just struck must not clip the head that struck it.
    if (player.hitCooldown > 0 && this.touchSide === player.side && Math.abs(this.ball.vx) > 450) return;
    const dx = this.ball.x - player.x;
    const dy = this.ball.y - player.y;
    const distance = Math.hypot(dx, dy);
    // A dash dives at the ball, so it reaches slightly further.
    const radius = this.headRadius(player) + PHYSICS.ballRadius + (player.dash > 0 ? 12 : 0);
    if (distance >= radius) return;
    const nx = distance > 0.001 ? dx / distance : 0;
    const ny = distance > 0.001 ? dy / distance : -1;
    this.ball.x = player.x + nx * (radius + 0.05);
    this.ball.y = player.y + ny * (radius + 0.05);
    const relative = (this.ball.vx - player.vx) * nx + (this.ball.vy - player.vy) * ny;
    if (relative >= 0) return;
    const incomingY = this.ball.vy;
    this.ball.vx -= 1.83 * relative * nx;
    this.ball.vy -= 1.83 * relative * ny;
    if (player.hitCooldown > 0) return;

    const other: Side = player.side === 0 ? 1 : 0;
    if (this.touchSide === player.side) this.touches += 1;
    else { this.touchSide = player.side; this.touches = 1; }
    if (this.touches > PHYSICS.maxTouches && !this.practice) {
      this.popup(player.x, player.y - 62, 'FOUR TOUCHES', '#b4523a', true);
      this.onSound?.('fault');
      this.awardPoint(other, true);
      return;
    }
    const airborne = !player.grounded;
    const floating = this.floating > 0 && this.floatSide === player.side;
    const kind: HitKind = airborne && floating ? 'perfect' : airborne && player.smash > 0
      ? (player.smash > PHYSICS.smashWindow - PHYSICS.perfectWindow ? 'perfect' : 'smash')
      : player.dash > 0 ? 'save' : player.set > 0 && !airborne ? 'set' : 'head';
    player.smash = 0;
    player.set = 0;
    const incoming = this.ball.mark ?? null;
    this.ball.mark = null;
    this.ball.curve = 0;
    if (incoming && player.giant > 0) {
      player.giant = 0;
      this.impact('shatter', player.x, player.y - 30, player.side);
      this.onSound?.('shatter', player.x, player.y - 30);
    }
    const burned = incoming === 'fire' && kind === 'head';
    const unleash = player.armed > 0 && kind !== 'set' && !burned && player.frozen <= 0 ? this.powerOf(player.side) : null;
    if (unleash) player.armed = 0;

    // A header is a powered physical contact, not a remote hit. The same
    // impulse model rewards momentum and jumping on either side of the net.
    const direction = player.side === 0 ? 1 : -1;
    const toNet = Math.abs(this.width / 2 - player.x);
    if (burned) {
      // A plain header cannot hold a fire ball: it pops up and the player slides.
      this.ball.vx = -direction * 190;
      this.ball.vy = -340;
      player.stun = 0.55;
      player.vx = -direction * 300;
    } else if (player.frozen > 0) {
      // Frozen players can only bump the ball straight up.
      this.ball.vx = direction * 12;
      this.ball.vy = -340;
    } else if (unleash === 'fire') this.smashBall(direction, true, POWER_RULES.fireSpeed);
    else if (unleash === 'curve') this.smashBall(direction, false, POWER_RULES.curveSpeed);
    else if (kind === 'smash' || kind === 'perfect') this.smashBall(direction, kind === 'perfect', floating ? POWER_RULES.fireSpeed : undefined);
    else if (kind === 'set') {
      this.ball.vx = toNet > 130 ? direction * 45 : -direction * 15;
      this.ball.vy = -640;
    } else if (kind === 'save') {
      this.ball.vx = direction * (this.width * 0.23 + toNet * 0.16);
      this.ball.vy = -640;
    } else if (ny < 0.45) {
      const returnSpeed = this.width * 0.285 + Math.abs(this.width / 2 - player.x) * 0.12;
      const jumpBoost = player.grounded ? 0 : 35 + Math.max(0, -player.vy) * 0.18;
      this.ball.vx = direction * returnSpeed * 0.95 + this.ball.vx * 0.12 + player.vx * 0.25 + nx * 65;
      this.ball.vy = -Math.max(515, Math.min(650, Math.abs(incomingY) * 0.55 + 345 + jumpBoost));
    }
    if (unleash === 'curve') {
      const forward = (player.side === 0 ? this.controls.right : this.mode === 'ai' ? Math.random() < 0.4 : this.secondControls.left);
      this.ball.curve = (forward ? 1 : -1) * direction * POWER_RULES.curveForce;
    }
    if (Math.abs(this.ball.vx) > 100) {
      if (unleash === 'fire' || (floating && kind === 'perfect')) this.ball.mark = 'fire';
      else if (kind === 'perfect' && player.frozen <= 0) this.ball.mark = 'perfect';
    }
    this.ball.spin = (this.ball.vx - player.vx) * 0.018;
    player.hitCooldown = 0.18;
    player.squash = 1;
    this.rally += 1;
    this.bestRally = Math.max(this.bestRally, this.rally);
    this.charge(player.side, CHARGE[kind]);
    if (burned) { this.impact('burn', this.ball.x, this.ball.y, player.side); this.onSound?.('burn'); }
    else this.impact(unleash === 'fire' ? 'perfect' : kind, this.ball.x, this.ball.y, player.side);
    if (airborne && kind === 'head') this.shake = Math.max(this.shake, 4.3);
    this.freeze = kind === 'perfect' ? 0.11 : kind === 'smash' ? 0.06 : kind === 'save' ? 0.045 : 0;
    if (unleash === 'fire') this.freeze = 0.12;
    if (!burned) this.onSound?.(unleash === 'fire' ? 'perfect' : kind);
    if (this.practice) {
      if (unleash) this.completeLesson(5);
      if (airborne) this.completeLesson(1);
      if (kind === 'set') this.completeLesson(2);
      if (kind === 'smash' || kind === 'perfect') this.completeLesson(3);
      if (kind === 'save') this.completeLesson(4);
    }
    if (this.rally === 4 || (this.rally > 4 && this.rally % 5 === 0)) {
      this.feedback = this.rally > 9 ? 'WHAT A RALLY!' : 'THAT\'S THE GOOD STUFF';
      this.feedbackLife = 1.3;
    }
    this.emit();
  }

  // Drive the ball as flat as it can go while still clearing the central net.
  private smashBall(direction: number, perfect: boolean, top: number = perfect ? PHYSICS.perfectSpeed : PHYSICS.smashSpeed) {
    const { gravity } = PHYSICS;
    const clearance = PHYSICS.netTop - PHYSICS.ballRadius - (perfect ? 12 : 26);
    let speed = top;
    let flat = 0;
    // From low and close to the wall, ease off until the ball can clear it.
    const center = this.width / 2;
    for (; speed > 150; speed *= 0.92) {
      // The ball has to be high enough at both edges of the net.
      flat = Math.min(...[-26, 20].map((edge) => {
        const time = Math.max(0.02, (center + direction * edge - this.ball.x) * direction / speed);
        return (clearance - this.ball.y - 0.5 * gravity * time * time) / time;
      }));
      // Stay under the ball's top speed, or the clamp would flatten the arc.
      if (flat >= -560 && (flat > 0 || Math.hypot(speed, flat) < PHYSICS.maxBallSpeed - 8)) break;
    }
    if (flat < -560) {
      // Too low beside the net to clear it, so pop it up for another touch.
      this.ball.vx = -direction * 40;
      this.ball.vy = -560;
      this.ball.mark = null;
      return;
    }
    this.ball.vx = direction * speed;
    this.ball.vy = clamp(flat, -560, perfect ? (top > PHYSICS.perfectSpeed ? 460 : 300) : 180);
  }

  private awardPoint(side: Side, fault = false) {
    this.score[side] += 1;
    this.fault = fault;
    this.charge(side === 0 ? 1 : 0, CHARGE.conceded);
    this.pointWinner = side;
    this.phase = 'point';
    this.phaseClock = 1.45;
    this.feedbackLife = 0;
    this.trail = [];
    this.impact('point', this.ball.x, fault ? this.ball.y : PHYSICS.floor - 6, side);
    this.onSound?.('point');
    if (this.score[side] >= 11 && this.score[side] - this.score[side === 0 ? 1 : 0] >= 2) {
      this.winner = side;
    }
    this.server = ((this.score[0] + this.score[1]) % 2) as Side;
    this.emit();
  }

  applyRemoteState(state: RemoteState) {
    const firstFrame = this.remoteState === null || this.width !== state.width;
    this.remoteState = state;
    this.width = state.width;
    this.phase = state.phase;
    this.score = [...state.score];
    this.server = state.server;
    this.winner = state.winner;
    this.pointWinner = state.pointWinner;
    this.rally = state.rally;
    this.bestRally = state.bestRally;
    this.seconds = state.seconds;
    this.feedback = state.feedback;
    this.feedbackLife = state.feedbackLife;
    this.touches = state.touches;
    this.touchSide = state.touchSide;
    this.fault = state.fault;
    this.powersOn = state.powersOn;
    this.powers = [...state.powers];
    this.characters = [...state.characters];
    this.helmets = [...state.helmets];
    this.court = state.court;
    this.floating = state.floating;
    this.floatSide = state.floatSide;
    this.wave = state.wave ? { ...state.wave } : null;
    state.players.forEach((player, side) => { this.players[side].meter = player.meter; });
    if (firstFrame || state.phase === 'countdown') {
      this.ball = { ...state.ball };
      this.players = state.players.map((player, index) => ({
        ...this.players[index], ...player, side: index as Side, hitCooldown: 0,
      })) as [Player, Player];
    }
    this.emit();
  }

  // Visual response to an event. The guest replays the host's events through it.
  impact(sound: Sound, x: number, y: number, side: Side = x < this.width / 2 ? 0 : 1) {
    const color = side === 0 ? '#52775a' : '#dc8b65';
    const hit = (shake: number, count: number, force: number, crowd: number) => {
      this.shake = Math.max(this.shake, shake);
      this.burst(x, y, color, count, force);
      this.crowd = Math.max(this.crowd, crowd);
    };
    switch (sound) {
      case 'net': this.shake = Math.max(this.shake, 2.4); this.burst(x, y, '#6e8867', 8, 100); break;
      case 'head': hit(2.5, 12, 130, Math.min(0.5, this.rally * 0.05)); this.ring(x, y, 34, color); break;
      case 'set': hit(1.5, 8, 80, 0.2); this.ring(x, y, 40, '#f3e2a8'); this.popup(x, y - 34, 'SET', '#5d7b5c'); break;
      case 'save': hit(5, 18, 170, 0.8); this.ring(x, y, 60, '#f7edcb'); this.popup(x, y - 40, 'WHAT A SAVE!', '#3f6b4a', true); break;
      case 'smash': hit(8, 22, 230, 0.7); this.ring(x, y, 70, '#f0b45c'); this.popup(x, y - 38, 'SMASH!', '#b8602f', true); break;
      case 'perfect':
        hit(12, 30, 300, 1);
        this.burst(x, y, '#f0b93f', 20, 340);
        this.ring(x, y, 78, '#fff4cf');
        this.ring(x, y, 118, '#f0b93f');
        this.popup(x, y - 40, 'PERFECT!', '#b07a12', true);
        break;
      case 'point':
        this.shake = Math.max(this.shake, 7);
        this.burst(x, y, side === 0 ? '#547e5d' : '#d88863', 25, 210);
        this.crowd = 1;
        break;
      case 'win': this.crowd = 1; break;
      case 'frozen': hit(4, 10, 120, 0.5); this.burst(x, y, '#a9dcf0', 22, 200); this.popup(x, y - 48, 'FROZEN!', '#2f7fa8', true); break;
      case 'dodge': this.crowd = Math.max(this.crowd, 0.7); this.popup(x, y - 48, 'DODGED!', '#3f6b4a', true); break;
      case 'shatter': hit(8, 10, 180, 1); this.burst(x, y, '#bfeee6', 26, 290); this.popup(x, y - 34, 'SHATTERED!', '#b4523a', true); break;
      case 'block': hit(5, 8, 120, 0.9); this.ring(x, y, 90, '#4fb8ae'); this.popup(x, y - 34, 'BLOCKED!', '#23857f', true); break;
      case 'burn': hit(7, 8, 140, 0.6); this.burst(x, y, '#f0803c', 22, 240); this.popup(x, y - 40, 'TOO HOT!', '#c2431f', true); break;
      default:
        if (isPowerId(sound)) {
          const { name, color: tint } = POWERS[sound];
          this.shake = Math.max(this.shake, 5);
          this.crowd = 1;
          this.ring(x, y, 80, tint);
          this.ring(x, y, 130, tint);
          this.burst(x, y, tint, 22, 220);
          this.popup(x, y - 66, `${name.toUpperCase()}!`, tint, true);
        }
    }
  }

  private ring(x: number, y: number, size: number, color: string) {
    this.rings.push({ x, y, life: 0.32, maxLife: 0.32, size, color });
    if (this.rings.length > 12) this.rings.shift();
  }

  private popup(x: number, y: number, text: string, color: string, big = false) {
    // A new callout replaces any it would cover.
    this.popups = this.popups.filter((old) => Math.abs(old.x - x) > 130 || Math.abs(old.y - y) > 44);
    this.popups.push({ x: clamp(x, 80, this.width - 80), y: Math.max(130, y), life: 0.9, text, color, big });
    if (this.popups.length > 4) this.popups.shift();
  }

  remoteCelebrate() { this.celebrate(); }

  private interpolateRemote(dt: number) {
    const target = this.remoteState!;
    const smoothing = 1 - Math.exp(-dt * 26);
    for (let i = 0; i < 2; i++) {
      const player = this.players[i];
      const next = target.players[i];
      player.x += (next.x - player.x) * smoothing;
      player.y += (next.y - player.y) * smoothing;
      player.vx = next.vx;
      player.vy = next.vy;
      player.grounded = next.grounded;
      player.squash = next.squash;
      player.smash = next.smash;
      player.set = next.set;
      player.dash = next.dash;
      player.dashDirection = Math.sign(next.vx);
      player.dashCooldown = next.dashCooldown;
      player.armed = next.armed;
      player.giant = next.giant;
      player.shield = next.shield;
      player.frozen = next.frozen;
      player.stun = next.stun;
    }
    const ball = this.ball;
    ball.x += (target.ball.x - ball.x) * smoothing;
    ball.y += (target.ball.y - ball.y) * smoothing;
    ball.vx = target.ball.vx;
    ball.vy = target.ball.vy;
    ball.angle = target.ball.angle;
    ball.spin = target.ball.spin;
    ball.curve = target.ball.curve;
    ball.mark = target.ball.mark;
    if (this.wave) this.wave.x += (this.wave.side === 0 ? 1 : -1) * POWER_RULES.waveSpeed * dt;
    if (this.phase === 'playing' && Math.hypot(ball.vx, ball.vy) > 80) {
      this.trailClock += dt;
      if (this.trailClock >= 0.024) {
        this.trailClock = 0;
        this.trail.unshift({ x: ball.x, y: ball.y });
        if (this.trail.length > 10) this.trail.pop();
      }
    }
  }

  private burst(x: number, y: number, color: string, count: number, force: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = (0.3 + Math.random() * 0.7) * force;
      const life = 0.3 + Math.random() * 0.35;
      this.particles.push({
        x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity - 50,
        life, maxLife: life, size: 2 + Math.random() * 3, color,
        rotation: Math.random() * 6.28, confetti: false,
      });
    }
    if (this.particles.length > 160) this.particles.splice(0, this.particles.length - 160);
  }

  private celebrate() {
    const colors = ['#cadd91', '#e8b36b', '#d98968', '#548269', '#f5eccb'];
    for (let i = 0; i < 80; i++) {
      this.particles.push({
        x: this.width / 2, y: 170, vx: (Math.random() - 0.5) * 720,
        vy: -120 - Math.random() * 360, life: 3, maxLife: 3,
        size: 4 + Math.random() * 5, color: colors[i % colors.length],
        rotation: Math.random() * 6.28, confetti: true,
      });
    }
  }

  private updateEffects(dt: number) {
    this.shake = Math.max(0, this.shake - dt * 24);
    this.feedbackLife = Math.max(0, this.feedbackLife - dt);
    this.crowd = Math.max(0, this.crowd - dt * 0.45);
    for (const ring of this.rings) ring.life -= dt;
    this.rings = this.rings.filter((ring) => ring.life > 0);
    for (const popup of this.popups) { popup.life -= dt; popup.y -= dt * 34; }
    this.popups = this.popups.filter((popup) => popup.life > 0);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += (p.confetti ? 180 : 400) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += dt * (p.confetti ? 3 : 7);
    }
  }
}