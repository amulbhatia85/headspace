export type Difficulty = 'chill' | 'rally' | 'ace';
export type MatchMode = 'ai' | 'local' | 'online';
export type Phase = 'ready' | 'countdown' | 'playing' | 'point' | 'paused' | 'over';
export type Side = 0 | 1;
export type Sound = 'head' | 'wall' | 'jump' | 'point' | 'win' | 'lose' | 'count';

export const PHYSICS = {
  height: 520,
  floor: 438,
  gravity: 880,
  headRadius: 29,
  ballRadius: 16,
  standingY: 389,
  wallTop: 322,
  wallWidth: 16,
  speed: 325,
  acceleration: 2300,
  jump: 445,
  maxBallSpeed: 920,
  step: 1 / 240,
} as const;

const LEVELS = {
  chill: { reaction: 0.27, error: 62, anticipation: 0.11, jumpChance: 0.52 },
  rally: { reaction: 0.13, error: 27, anticipation: 0.18, jumpChance: 0.86 },
  ace: { reaction: 0.065, error: 7, anticipation: 0.24, jumpChance: 0.98 },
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
}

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
  ball: { x: number; y: number; vx: number; vy: number; angle: number; spin: number };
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
  ball.vy += PHYSICS.gravity * dt;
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
  if (ball.x < r + 5) {
    ball.x = r + 5;
    ball.vx = Math.abs(ball.vx) * 0.82;
    impact?.(ball.x - r, ball.y);
  } else if (ball.x > width - r - 5) {
    ball.x = width - r - 5;
    ball.vx = -Math.abs(ball.vx) * 0.82;
    impact?.(ball.x + r, ball.y);
  }
  if (ball.y < r + 8) {
    ball.y = r + 8;
    ball.vy = Math.abs(ball.vy) * 0.72;
  }

  const left = width / 2 - PHYSICS.wallWidth / 2;
  const right = width / 2 + PHYSICS.wallWidth / 2;
  const closestX = clamp(ball.x, left, right);
  const closestY = clamp(ball.y, PHYSICS.wallTop, PHYSICS.floor + 20);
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
      { depth: ball.y - PHYSICS.wallTop, nx: 0, ny: -1 },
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
  onSound?: (sound: Sound) => void;
  onFinish?: (result: MatchResult) => void;

  private accumulator = 0;
  private phaseClock = 0;
  private previousPhase: Phase = 'playing';
  private aiClock = 0;
  private aiDirection = 0;
  private aiJumpTime = 0;
  private trailClock = 0;
  private wallCooldown = 0;
  private lastSecond = 0;
  private lastCount = 0;
  private remoteState: RemoteState | null = null;
  private jumpBuffers: [number, number] = [0, 0];

  private wallImpact = (x: number, y: number) => {
    if (this.wallCooldown > 0) return;
    this.wallCooldown = 0.08;
    this.shake = Math.max(this.shake, 2.4);
    this.burst(x, y, '#6e8867', 8, 100);
    this.onSound?.('wall');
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
    };
  }

  get snapshot(): Snapshot {
    return {
      phase: this.phase, mode: this.mode, score: [...this.score], difficulty: this.difficulty,
      rally: this.rally, bestRally: this.bestRally, seconds: Math.floor(this.seconds),
      countdown: this.replication && this.remoteState ? this.remoteState.countdown : Math.max(1, Math.ceil(this.phaseClock / 0.5)),
      winner: this.winner, pointWinner: this.pointWinner, server: this.server,
    };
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
    this.score = [0, 0];
    this.rally = 0;
    this.bestRally = 0;
    this.seconds = 0;
    this.lastSecond = 0;
    this.winner = null;
    this.pointWinner = null;
    this.server = 0;
    this.particles = [];
    this.feedback = '';
    this.feedbackLife = 0;
    this.shake = 0;
    this.clearControls();
    this.prepareServe();
    this.phase = 'countdown';
    this.phaseClock = 1.5;
    this.lastCount = 3;
    this.accumulator = 0;
    this.onSound?.('count');
    this.emit();
  }

  private prepareServe() {
    this.players = [this.makePlayer(0), this.makePlayer(1)];
    this.ball = {
      x: this.players[this.server].x, y: 166,
      vx: this.server === 0 ? 22 : -22, vy: 0, angle: 0, spin: 1.5,
    };
    this.trail = [];
    this.rally = 0;
    this.aiClock = 0;
    this.aiDirection = 0;
    this.aiJumpTime = 0;
  }

  clearControls() {
    this.controls = { left: false, right: false, jump: false };
    this.secondControls = { left: false, right: false, jump: false };
    this.jumpBuffers = [0, 0];
  }

  queueJump(side: Side = 0) { this.jumpBuffers[side] = 0.14; }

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
    this.accumulator += safeDt;
    while (this.accumulator >= PHYSICS.step) {
      this.step(PHYSICS.step);
      this.accumulator -= PHYSICS.step;
    }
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

    this.seconds += dt;
    if (Math.floor(this.seconds) !== this.lastSecond) {
      this.lastSecond = Math.floor(this.seconds);
      this.emit();
    }
    this.moveControlledPlayer(0, this.controls, dt);
    if (this.mode !== 'ai') {
      this.moveControlledPlayer(1, this.secondControls, dt);
    } else {
      this.updateAI(dt);
      this.movePlayer(this.players[1], this.aiDirection, this.aiJumpTime > 0, dt);
    }
    this.wallCooldown -= dt;
    integrateBall(this.ball, this.width, dt, this.wallImpact);
    for (const player of this.players) this.collideHead(player);
    // A moving head can displace the ball into a nearby wall. Re-solve the
    // static contacts without advancing time, including the outside fences.
    integrateBall(this.ball, this.width, 0, this.wallImpact);

    this.trailClock += dt;
    if (this.trailClock >= 0.018) {
      this.trailClock = 0;
      this.trail.unshift({ x: this.ball.x, y: this.ball.y });
      if (this.trail.length > 10) this.trail.pop();
    }
    if (this.ball.y + PHYSICS.ballRadius >= PHYSICS.floor) {
      this.ball.y = PHYSICS.floor - PHYSICS.ballRadius;
      this.awardPoint(this.ball.x < this.width / 2 ? 1 : 0);
    }
  }

  private moveControlledPlayer(side: Side, controls: Controls, dt: number) {
    const player = this.players[side];
    const wasGrounded = player.grounded;
    this.jumpBuffers[side] = Math.max(0, this.jumpBuffers[side] - dt);
    this.movePlayer(player, Number(controls.right) - Number(controls.left), controls.jump || this.jumpBuffers[side] > 0, dt);
    if (wasGrounded && !player.grounded) this.jumpBuffers[side] = 0;
  }

  // Both humans and the AI use identical movement and contact rules.
  private movePlayer(player: Player, direction: number, jump: boolean, dt: number) {
    player.hitCooldown = Math.max(0, player.hitCooldown - dt);
    player.squash = approach(player.squash, 0, dt * 4);
    player.vx = approach(player.vx, direction * PHYSICS.speed, PHYSICS.acceleration * dt);
    if (jump && player.grounded) {
      player.vy = -PHYSICS.jump;
      player.grounded = false;
      player.squash = -0.6;
      this.burst(player.x, PHYSICS.floor, '#f7e8cc', 5, 58);
      if (player.side === 0 || this.mode !== 'ai') this.onSound?.('jump');
    }
    player.vy += PHYSICS.gravity * dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    const minX = player.side === 0 ? 43 : this.width / 2 + 45;
    const maxX = player.side === 0 ? this.width / 2 - 45 : this.width - 43;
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
    this.aiClock -= dt;
    this.aiJumpTime = Math.max(0, this.aiJumpTime - dt);
    if (this.aiClock > 0) return;
    const settings = LEVELS[this.difficulty];
    this.aiClock = settings.reaction;
    const player = this.players[1];
    const landing = predictLanding(this.ball, this.width);
    const ownSide = landing.x > this.width / 2 + 22;
    const error = (Math.random() - 0.5) * settings.error * 2;
    const target = ownSide
      ? clamp(landing.x + error + 5, this.width / 2 + 48, this.width - 48)
      : this.width * 0.72;
    const delta = target - player.x;
    this.aiDirection = Math.abs(delta) > 12 ? Math.sign(delta) : 0;

    const futureX = this.ball.x + this.ball.vx * settings.anticipation;
    const close = Math.abs(futureX - player.x) < 65;
    const reachable = this.ball.y > 224 && this.ball.y < 350;
    if (player.grounded && this.ball.x > this.width / 2 && this.ball.vy > -20 && close && reachable && Math.random() < settings.jumpChance) {
      this.aiJumpTime = 0.16;
    }
  }

  private collideHead(player: Player) {
    const dx = this.ball.x - player.x;
    const dy = this.ball.y - player.y;
    const distance = Math.hypot(dx, dy);
    const radius = PHYSICS.headRadius + PHYSICS.ballRadius;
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

    // A header is a powered physical contact, not a remote hit. The same
    // impulse model rewards momentum and jumping on either side of the wall.
    if (ny < 0.45) {
      const direction = player.side === 0 ? 1 : -1;
      const returnSpeed = this.width * 0.285 + Math.abs(this.width / 2 - player.x) * 0.12;
      const jumpBoost = player.grounded ? 0 : 35 + Math.max(0, -player.vy) * 0.18;
      this.ball.vx = direction * returnSpeed * 0.95 + this.ball.vx * 0.12 + player.vx * 0.25 + nx * 65;
      this.ball.vy = -Math.max(515, Math.min(650, Math.abs(incomingY) * 0.55 + 345 + jumpBoost));
    }
    this.ball.spin = (this.ball.vx - player.vx) * 0.018;
    player.hitCooldown = 0.18;
    player.squash = 1;
    this.rally += 1;
    this.bestRally = Math.max(this.bestRally, this.rally);
    this.shake = Math.max(this.shake, player.grounded ? 2.5 : 4.3);
    this.burst(this.ball.x, this.ball.y, player.side === 0 ? '#52775a' : '#dc8b65', 12, 130);
    this.onSound?.('head');
    if (this.rally === 4 || (this.rally > 4 && this.rally % 5 === 0)) {
      this.feedback = this.rally > 9 ? 'WHAT A RALLY!' : 'THAT\'S THE GOOD STUFF';
      this.feedbackLife = 1.3;
    }
    this.emit();
  }

  private awardPoint(side: Side) {
    this.score[side] += 1;
    this.pointWinner = side;
    this.phase = 'point';
    this.phaseClock = 1.45;
    this.shake = 7;
    this.feedbackLife = 0;
    this.trail = [];
    this.burst(this.ball.x, PHYSICS.floor - 6, side === 0 ? '#547e5d' : '#d88863', 25, 210);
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
    if (firstFrame || state.phase === 'countdown') {
      this.ball = { ...state.ball };
      this.players = state.players.map((player, index) => ({
        ...this.players[index], ...player, side: index as Side, hitCooldown: 0,
      })) as [Player, Player];
    }
    this.emit();
  }

  remoteImpact(x: number, y: number, force = 1) {
    this.shake = Math.max(this.shake, force * 3.5);
    this.burst(x, y, '#6e8867', Math.round(6 * force), 110 * force);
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
    }
    const ball = this.ball;
    ball.x += (target.ball.x - ball.x) * smoothing;
    ball.y += (target.ball.y - ball.y) * smoothing;
    ball.vx = target.ball.vx;
    ball.vy = target.ball.vy;
    ball.angle = target.ball.angle;
    ball.spin = target.ball.spin;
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