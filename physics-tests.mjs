// tests/physics.test.ts
import assert from "node:assert/strict";

// src/game/engine.ts
var PHYSICS = {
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
  step: 1 / 240
};
var LEVELS = {
  chill: { reaction: 0.27, error: 62, anticipation: 0.11, jumpChance: 0.52 },
  rally: { reaction: 0.13, error: 27, anticipation: 0.18, jumpChance: 0.86 },
  ace: { reaction: 0.065, error: 7, anticipation: 0.24, jumpChance: 0.98 }
};
var clamp = (value, min, max) => Math.max(min, Math.min(max, value));
var approach = (value, target, amount) => value < target ? Math.min(target, value + amount) : Math.max(target, value - amount);
function integrateBall(ball2, width, dt, impact) {
  ball2.vy += PHYSICS.gravity * dt;
  ball2.vx *= Math.exp(-0.018 * dt);
  const speed = Math.hypot(ball2.vx, ball2.vy);
  if (speed > PHYSICS.maxBallSpeed) {
    ball2.vx *= PHYSICS.maxBallSpeed / speed;
    ball2.vy *= PHYSICS.maxBallSpeed / speed;
  }
  ball2.x += ball2.vx * dt;
  ball2.y += ball2.vy * dt;
  ball2.angle += ball2.spin * dt;
  const r = PHYSICS.ballRadius;
  if (ball2.x < r + 5) {
    ball2.x = r + 5;
    ball2.vx = Math.abs(ball2.vx) * 0.82;
    impact?.(ball2.x - r, ball2.y);
  } else if (ball2.x > width - r - 5) {
    ball2.x = width - r - 5;
    ball2.vx = -Math.abs(ball2.vx) * 0.82;
    impact?.(ball2.x + r, ball2.y);
  }
  if (ball2.y < r + 8) {
    ball2.y = r + 8;
    ball2.vy = Math.abs(ball2.vy) * 0.72;
  }
  const left = width / 2 - PHYSICS.wallWidth / 2;
  const right = width / 2 + PHYSICS.wallWidth / 2;
  const closestX = clamp(ball2.x, left, right);
  const closestY = clamp(ball2.y, PHYSICS.wallTop, PHYSICS.floor + 20);
  const dx = ball2.x - closestX;
  const dy = ball2.y - closestY;
  const distance = Math.hypot(dx, dy);
  if (distance >= r) return;
  let nx;
  let ny;
  let penetration;
  if (distance > 1e-4) {
    nx = dx / distance;
    ny = dy / distance;
    penetration = r - distance;
  } else {
    const faces = [
      { depth: ball2.x - left, nx: -1, ny: 0 },
      { depth: right - ball2.x, nx: 1, ny: 0 },
      { depth: ball2.y - PHYSICS.wallTop, nx: 0, ny: -1 }
    ].sort((a, b) => a.depth - b.depth);
    nx = faces[0].nx;
    ny = faces[0].ny;
    penetration = r + faces[0].depth;
  }
  ball2.x += nx * (penetration + 0.01);
  ball2.y += ny * (penetration + 0.01);
  const normalVelocity = ball2.vx * nx + ball2.vy * ny;
  if (normalVelocity < 0) {
    ball2.vx -= 1.79 * normalVelocity * nx;
    ball2.vy -= 1.79 * normalVelocity * ny;
    const tangent = ball2.vx * -ny + ball2.vy * nx;
    ball2.vx -= tangent * -ny * 0.025;
    ball2.vy -= tangent * nx * 0.025;
    ball2.spin += tangent * 0.012;
    impact?.(closestX, closestY);
  }
}
function predictLanding(ball2, width) {
  const forecast = { ...ball2 };
  const contactY = PHYSICS.standingY - PHYSICS.headRadius - PHYSICS.ballRadius;
  for (let time = 0; time < 2.5; time += 1 / 120) {
    integrateBall(forecast, width, 1 / 120);
    if (forecast.vy > 0 && forecast.y >= contactY) return { x: forecast.x, time };
  }
  return { x: forecast.x, time: 2.5 };
}
var GameEngine = class {
  width;
  phase = "ready";
  mode;
  replication = false;
  onlineSide = 0;
  playerNames = ["Player 1", "Player 2"];
  difficulty;
  score = [0, 0];
  players;
  ball;
  controls = { left: false, right: false, jump: false };
  secondControls = { left: false, right: false, jump: false };
  particles = [];
  trail = [];
  rally = 0;
  bestRally = 0;
  seconds = 0;
  visualTime = 0;
  shake = 0;
  winner = null;
  pointWinner = null;
  server = 0;
  feedback = "";
  feedbackLife = 0;
  onChange;
  onSound;
  onFinish;
  accumulator = 0;
  phaseClock = 0;
  previousPhase = "playing";
  aiClock = 0;
  aiDirection = 0;
  aiJumpTime = 0;
  trailClock = 0;
  wallCooldown = 0;
  lastSecond = 0;
  lastCount = 0;
  remoteState = null;
  jumpBuffers = [0, 0];
  wallImpact = (x, y) => {
    if (this.wallCooldown > 0) return;
    this.wallCooldown = 0.08;
    this.shake = Math.max(this.shake, 2.4);
    this.burst(x, y, "#6e8867", 8, 100);
    this.onSound?.("wall");
  };
  constructor(width = 1200, difficulty = "rally", mode = "ai") {
    this.width = width;
    this.difficulty = difficulty;
    this.mode = mode;
    this.players = [this.makePlayer(0), this.makePlayer(1)];
    this.ball = { x: width * (width < 1e3 ? 0.15 : 0.335), y: 189, vx: 0, vy: 0, angle: -0.2, spin: 0 };
  }
  makePlayer(side) {
    return {
      side,
      x: this.width * (side === 0 ? 0.235 : 0.765),
      y: PHYSICS.standingY,
      vx: 0,
      vy: 0,
      grounded: true,
      hitCooldown: 0,
      squash: 0
    };
  }
  get snapshot() {
    return {
      phase: this.phase,
      mode: this.mode,
      score: [...this.score],
      difficulty: this.difficulty,
      rally: this.rally,
      bestRally: this.bestRally,
      seconds: Math.floor(this.seconds),
      countdown: this.replication && this.remoteState ? this.remoteState.countdown : Math.max(1, Math.ceil(this.phaseClock / 0.5)),
      winner: this.winner,
      pointWinner: this.pointWinner,
      server: this.server
    };
  }
  emit() {
    this.onChange?.(this.snapshot);
  }
  setDifficulty(difficulty) {
    this.difficulty = difficulty;
    this.aiClock = 0;
    this.emit();
  }
  start(mode = this.mode) {
    this.mode = mode;
    this.score = [0, 0];
    this.rally = 0;
    this.bestRally = 0;
    this.seconds = 0;
    this.lastSecond = 0;
    this.winner = null;
    this.pointWinner = null;
    this.server = 0;
    this.particles = [];
    this.feedback = "";
    this.feedbackLife = 0;
    this.shake = 0;
    this.clearControls();
    this.prepareServe();
    this.phase = "countdown";
    this.phaseClock = 1.5;
    this.lastCount = 3;
    this.accumulator = 0;
    this.onSound?.("count");
    this.emit();
  }
  prepareServe() {
    this.players = [this.makePlayer(0), this.makePlayer(1)];
    this.ball = {
      x: this.players[this.server].x,
      y: 166,
      vx: this.server === 0 ? 22 : -22,
      vy: 0,
      angle: 0,
      spin: 1.5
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
  queueJump(side = 0) {
    this.jumpBuffers[side] = 0.14;
  }
  pause() {
    if (!["playing", "countdown", "point"].includes(this.phase)) return;
    this.previousPhase = this.phase;
    this.phase = "paused";
    this.clearControls();
    this.emit();
  }
  resume() {
    if (this.phase !== "paused") return;
    this.phase = this.previousPhase;
    this.accumulator = 0;
    this.emit();
  }
  togglePause() {
    this.phase === "paused" ? this.resume() : this.pause();
  }
  tick(dt) {
    const safeDt = clamp(dt, 0, 0.05);
    this.visualTime += safeDt;
    if (this.replication) {
      this.updateEffects(safeDt);
      if (this.remoteState) this.interpolateRemote(safeDt);
      return;
    }
    if (this.phase === "paused") return;
    this.accumulator += safeDt;
    while (this.accumulator >= PHYSICS.step) {
      this.step(PHYSICS.step);
      this.accumulator -= PHYSICS.step;
    }
  }
  step(dt) {
    this.updateEffects(dt);
    if (this.phase === "ready" || this.phase === "over") return;
    if (this.phase === "countdown") {
      this.phaseClock -= dt;
      const count = Math.max(1, Math.ceil(this.phaseClock / 0.5));
      if (count !== this.lastCount) {
        this.lastCount = count;
        this.onSound?.("count");
        this.emit();
      }
      if (this.phaseClock <= 0) {
        this.phase = "playing";
        this.feedback = "MAKE SOME AIRTIME";
        this.feedbackLife = 1;
        this.emit();
      }
      return;
    }
    if (this.phase === "point") {
      this.phaseClock -= dt;
      if (this.phaseClock <= 0) {
        if (this.winner !== null) {
          this.phase = "over";
          this.onSound?.(this.mode !== "ai" || this.winner === 0 ? "win" : "lose");
          if (this.mode !== "ai" || this.winner === 0) this.celebrate();
          this.onFinish?.({
            mode: this.mode,
            winner: this.winner,
            score: [...this.score],
            difficulty: this.difficulty,
            bestRally: this.bestRally,
            seconds: Math.round(this.seconds),
            won: this.winner === 0
          });
        } else {
          this.prepareServe();
          this.phase = "countdown";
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
    if (this.mode !== "ai") {
      this.moveControlledPlayer(1, this.secondControls, dt);
    } else {
      this.updateAI(dt);
      this.movePlayer(this.players[1], this.aiDirection, this.aiJumpTime > 0, dt);
    }
    this.wallCooldown -= dt;
    integrateBall(this.ball, this.width, dt, this.wallImpact);
    for (const player of this.players) this.collideHead(player);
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
  moveControlledPlayer(side, controls, dt) {
    const player = this.players[side];
    const wasGrounded = player.grounded;
    this.jumpBuffers[side] = Math.max(0, this.jumpBuffers[side] - dt);
    this.movePlayer(player, Number(controls.right) - Number(controls.left), controls.jump || this.jumpBuffers[side] > 0, dt);
    if (wasGrounded && !player.grounded) this.jumpBuffers[side] = 0;
  }
  // Both humans and the AI use identical movement and contact rules.
  movePlayer(player, direction, jump, dt) {
    player.hitCooldown = Math.max(0, player.hitCooldown - dt);
    player.squash = approach(player.squash, 0, dt * 4);
    player.vx = approach(player.vx, direction * PHYSICS.speed, PHYSICS.acceleration * dt);
    if (jump && player.grounded) {
      player.vy = -PHYSICS.jump;
      player.grounded = false;
      player.squash = -0.6;
      this.burst(player.x, PHYSICS.floor, "#f7e8cc", 5, 58);
      if (player.side === 0 || this.mode !== "ai") this.onSound?.("jump");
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
        this.burst(player.x, PHYSICS.floor, "#f7e8cc", 5, 45);
      }
      player.y = PHYSICS.standingY;
      player.vy = 0;
      player.grounded = true;
    }
  }
  updateAI(dt) {
    this.aiClock -= dt;
    this.aiJumpTime = Math.max(0, this.aiJumpTime - dt);
    if (this.aiClock > 0) return;
    const settings = LEVELS[this.difficulty];
    this.aiClock = settings.reaction;
    const player = this.players[1];
    const landing = predictLanding(this.ball, this.width);
    const ownSide = landing.x > this.width / 2 + 22;
    const error = (Math.random() - 0.5) * settings.error * 2;
    const target = ownSide ? clamp(landing.x + error + 5, this.width / 2 + 48, this.width - 48) : this.width * 0.72;
    const delta = target - player.x;
    this.aiDirection = Math.abs(delta) > 12 ? Math.sign(delta) : 0;
    const futureX = this.ball.x + this.ball.vx * settings.anticipation;
    const close = Math.abs(futureX - player.x) < 65;
    const reachable = this.ball.y > 224 && this.ball.y < 350;
    if (player.grounded && this.ball.x > this.width / 2 && this.ball.vy > -20 && close && reachable && Math.random() < settings.jumpChance) {
      this.aiJumpTime = 0.16;
    }
  }
  collideHead(player) {
    const dx = this.ball.x - player.x;
    const dy = this.ball.y - player.y;
    const distance = Math.hypot(dx, dy);
    const radius = PHYSICS.headRadius + PHYSICS.ballRadius;
    if (distance >= radius) return;
    const nx = distance > 1e-3 ? dx / distance : 0;
    const ny = distance > 1e-3 ? dy / distance : -1;
    this.ball.x = player.x + nx * (radius + 0.05);
    this.ball.y = player.y + ny * (radius + 0.05);
    const relative = (this.ball.vx - player.vx) * nx + (this.ball.vy - player.vy) * ny;
    if (relative >= 0) return;
    const incomingY = this.ball.vy;
    this.ball.vx -= 1.83 * relative * nx;
    this.ball.vy -= 1.83 * relative * ny;
    if (player.hitCooldown > 0) return;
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
    this.burst(this.ball.x, this.ball.y, player.side === 0 ? "#52775a" : "#dc8b65", 12, 130);
    this.onSound?.("head");
    if (this.rally === 4 || this.rally > 4 && this.rally % 5 === 0) {
      this.feedback = this.rally > 9 ? "WHAT A RALLY!" : "THAT'S THE GOOD STUFF";
      this.feedbackLife = 1.3;
    }
    this.emit();
  }
  awardPoint(side) {
    this.score[side] += 1;
    this.pointWinner = side;
    this.phase = "point";
    this.phaseClock = 1.45;
    this.shake = 7;
    this.feedbackLife = 0;
    this.trail = [];
    this.burst(this.ball.x, PHYSICS.floor - 6, side === 0 ? "#547e5d" : "#d88863", 25, 210);
    this.onSound?.("point");
    if (this.score[side] >= 11 && this.score[side] - this.score[side === 0 ? 1 : 0] >= 2) {
      this.winner = side;
    }
    this.server = (this.score[0] + this.score[1]) % 2;
    this.emit();
  }
  applyRemoteState(state) {
    const firstFrame = this.remoteState === null;
    this.remoteState = state;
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
    if (firstFrame || state.phase === "countdown") {
      this.ball = { ...state.ball };
      this.players = state.players.map((player, index) => ({
        ...this.players[index],
        ...player,
        side: index,
        hitCooldown: 0
      }));
    }
    this.emit();
  }
  remoteImpact(x, y, force = 1) {
    this.shake = Math.max(this.shake, force * 3.5);
    this.burst(x, y, "#6e8867", Math.round(6 * force), 110 * force);
  }
  remoteCelebrate() {
    this.celebrate();
  }
  interpolateRemote(dt) {
    const target = this.remoteState;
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
    const ball2 = this.ball;
    ball2.x += (target.ball.x - ball2.x) * smoothing;
    ball2.y += (target.ball.y - ball2.y) * smoothing;
    ball2.vx = target.ball.vx;
    ball2.vy = target.ball.vy;
    ball2.angle = target.ball.angle;
    ball2.spin = target.ball.spin;
    if (this.phase === "playing" && Math.hypot(ball2.vx, ball2.vy) > 80) {
      this.trailClock += dt;
      if (this.trailClock >= 0.024) {
        this.trailClock = 0;
        this.trail.unshift({ x: ball2.x, y: ball2.y });
        if (this.trail.length > 10) this.trail.pop();
      }
    }
  }
  burst(x, y, color, count, force) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = (0.3 + Math.random() * 0.7) * force;
      const life = 0.3 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 50,
        life,
        maxLife: life,
        size: 2 + Math.random() * 3,
        color,
        rotation: Math.random() * 6.28,
        confetti: false
      });
    }
    if (this.particles.length > 160) this.particles.splice(0, this.particles.length - 160);
  }
  celebrate() {
    const colors = ["#cadd91", "#e8b36b", "#d98968", "#548269", "#f5eccb"];
    for (let i = 0; i < 80; i++) {
      this.particles.push({
        x: this.width / 2,
        y: 170,
        vx: (Math.random() - 0.5) * 720,
        vy: -120 - Math.random() * 360,
        life: 3,
        maxLife: 3,
        size: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        rotation: Math.random() * 6.28,
        confetti: true
      });
    }
  }
  updateEffects(dt) {
    this.shake = Math.max(0, this.shake - dt * 24);
    this.feedbackLife = Math.max(0, this.feedbackLife - dt);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += (p.confetti ? 180 : 400) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += dt * (p.confetti ? 3 : 7);
    }
  }
};

// tests/physics.test.ts
var ball = (values = {}) => ({ x: 200, y: 180, vx: 0, vy: 0, angle: 0, spin: 0, ...values });
var advance = (engine, seconds) => {
  for (let i = 0; i < Math.ceil(seconds * 240); i++) engine.tick(1 / 240);
};
var passed = 0;
function test(name, check) {
  check();
  console.log(`PASS ${name}`);
  passed++;
}
test("gravity, velocity and rotation advance together", () => {
  const b = ball({ vx: 100, spin: 3 });
  integrateBall(b, 1200, 1 / 240);
  assert(b.x > 200 && b.y > 180 && b.vy > 0 && b.angle > 0);
});
test("wall sides reflect the ball without tunneling", () => {
  const left = ball({ x: 575, y: 360, vx: 920, vy: 0 });
  integrateBall(left, 1200, 1 / 240);
  assert(left.vx < 0 && left.x <= 576);
  const right = ball({ x: 625, y: 360, vx: -920, vy: 0 });
  integrateBall(right, 1200, 1 / 240);
  assert(right.vx > 0 && right.x >= 624);
});
test("wall top and corners have different physical normals", () => {
  const top = ball({ x: 600, y: 305, vy: 700 });
  integrateBall(top, 1200, 1 / 240);
  assert(top.vy < 0 && top.y <= 306);
  const corner = ball({ x: 582, y: 311, vx: 300, vy: 300 });
  integrateBall(corner, 1200, 1 / 240);
  assert(corner.vx < 0 && corner.vy < 0);
  assert(Math.hypot(corner.x - 592, corner.y - 322) >= 16);
});
test("the ball stays outside solid wall geometry at maximum speed", () => {
  for (const direction of [-1, 1]) {
    for (let y = 290; y < 420; y += 6) {
      const b = ball({ x: direction === 1 ? 550 : 650, y, vx: direction * 920, vy: -30 });
      for (let i = 0; i < 24; i++) {
        integrateBall(b, 1200, 1 / 240);
        const closestX = Math.max(592, Math.min(608, b.x));
        const closestY = Math.max(322, Math.min(458, b.y));
        assert(Math.hypot(b.x - closestX, b.y - closestY) >= 15.99);
      }
    }
  }
});
test("heading is contact-based and the first rally starts in three seconds", () => {
  const engine = new GameEngine();
  engine.start();
  advance(engine, 2.5);
  assert(engine.bestRally >= 1);
  assert(engine.ball.vx > 0);
});
test("a close-range header cannot push the ball through the wall", () => {
  const engine = new GameEngine();
  engine.start();
  engine.phase = "playing";
  engine.players[0].x = 555;
  engine.ball = ball({ x: 576, y: PHYSICS.standingY - 5, vx: -100, vy: 30 });
  for (let i = 0; i < 60; i++) {
    engine.tick(1 / 240);
    const closestX = Math.max(592, Math.min(608, engine.ball.x));
    const closestY = Math.max(322, Math.min(458, engine.ball.y));
    assert(Math.hypot(engine.ball.x - closestX, engine.ball.y - closestY) >= 15.99);
    assert(Math.hypot(engine.ball.vx, engine.ball.vy) <= PHYSICS.maxBallSpeed + 1e-3);
  }
});
test("human and bot share movement and jump limits", () => {
  const engine = new GameEngine();
  const drive = engine;
  const [human, bot] = engine.players;
  for (let i = 0; i < 60; i++) {
    drive.movePlayer(human, 1, i === 0, 1 / 240);
    drive.movePlayer(bot, -1, i === 0, 1 / 240);
    assert.equal(human.vy, bot.vy);
    assert.equal(human.y, bot.y);
    assert.equal(human.vx, -bot.vx);
  }
  assert.equal(human.vx, PHYSICS.speed);
  assert(human.y < PHYSICS.standingY - 50);
});
test("a jump tap between rendered frames is buffered, including before landing", () => {
  const engine = new GameEngine();
  engine.start();
  engine.phase = "playing";
  engine.queueJump();
  engine.controls.jump = false;
  engine.tick(1 / 60);
  assert(engine.players[0].vy < -400);
  engine.players[0].y = PHYSICS.standingY - 1;
  engine.players[0].vy = 100;
  engine.players[0].grounded = false;
  engine.queueJump();
  engine.tick(0.03);
  assert(engine.players[0].vy < -400);
});
test("fixed-step outcomes agree at 60 Hz and 144 Hz", () => {
  const random = Math.random;
  Math.random = () => 0.5;
  try {
    const play = (hz) => {
      const engine = new GameEngine();
      engine.start();
      for (let frame = 0; frame < 14.25 * hz; frame++) engine.tick(1 / hz);
      return engine;
    };
    const sixty = play(60);
    const highRefresh = play(144);
    assert.deepEqual(sixty.score, highRefresh.score);
    assert.equal(sixty.bestRally, highRefresh.bestRally);
    assert.equal(sixty.phase, highRefresh.phase);
    assert(Math.abs(sixty.ball.x - highRefresh.ball.x) < 5);
    assert(Math.abs(sixty.ball.y - highRefresh.ball.y) < 5);
  } finally {
    Math.random = random;
  }
});
test("pause freezes the simulation and resume preserves it", () => {
  const engine = new GameEngine();
  engine.start();
  advance(engine, 1.8);
  engine.pause();
  const before = JSON.stringify({ ball: engine.ball, score: engine.score, time: engine.seconds });
  advance(engine, 5);
  assert.equal(before, JSON.stringify({ ball: engine.ball, score: engine.score, time: engine.seconds }));
  engine.resume();
  advance(engine, 0.1);
  assert(engine.seconds > JSON.parse(before).time);
});
test("a ground hit gives exactly one point to the opposing side", () => {
  const engine = new GameEngine();
  engine.start();
  engine.phase = "playing";
  engine.ball = ball({ x: 70, y: PHYSICS.floor - 16, vy: 100 });
  advance(engine, 0.5);
  assert.deepEqual(engine.score, [0, 1]);
  assert.equal(engine.phase, "point");
  advance(engine, 2.2);
  assert.equal(engine.phase, "playing");
  assert.deepEqual(engine.score, [0, 1]);
});
test("11 requires a two-point lead, and a finished match fires once", () => {
  const engine = new GameEngine();
  let finished = 0;
  engine.onFinish = () => {
    finished++;
  };
  engine.start();
  engine.score = [10, 10];
  engine.phase = "playing";
  engine.ball = ball({ x: 1120, y: PHYSICS.floor - 16, vy: 100 });
  advance(engine, 0.1);
  assert.deepEqual(engine.score, [11, 10]);
  assert.equal(engine.winner, null);
  advance(engine, 2.5);
  engine.ball = ball({ x: 1120, y: PHYSICS.floor - 16, vy: 100 });
  advance(engine, 0.1);
  assert.deepEqual(engine.score, [12, 10]);
  assert.equal(engine.winner, 0);
  advance(engine, 4);
  assert.equal(engine.phase, "over");
  assert.equal(finished, 1);
  engine.start();
  assert.deepEqual(engine.score, [0, 0]);
  assert.equal(engine.phase, "countdown");
});
test("AI forecasting uses live gravity and respects the wall", () => {
  const b = ball({ x: 570, y: 350, vx: 300, vy: 40 });
  const forecast = predictLanding(b, 1200);
  assert(forecast.x < 600);
  assert.equal(b.x, 570);
});
test("mobile court and desktop court remain finite during long play", () => {
  for (const width of [800, 1200]) {
    const engine = new GameEngine(width, "ace");
    engine.start();
    for (let frame = 0; frame < 60 * 90; frame++) {
      if (engine.phase === "over") engine.start();
      const target = predictLanding(engine.ball, width);
      engine.controls.left = target.x < engine.players[0].x - 10;
      engine.controls.right = target.x > engine.players[0].x + 10;
      engine.controls.jump = false;
      engine.tick(1 / 60);
      assert(Number.isFinite(engine.ball.x) && Number.isFinite(engine.ball.y));
      assert(engine.players[0].x < width / 2 - 28);
      assert(engine.players[1].x > width / 2 + 28);
      assert(engine.players.every((p) => Math.abs(p.vx) <= PHYSICS.speed));
    }
  }
});
test("local mode never activates the AI controller", () => {
  const engine = new GameEngine(1200, "ace");
  engine.start("local");
  engine.phase = "playing";
  engine.ball = ball({ x: 1100, y: 160, vy: 0 });
  const initialX = engine.players[1].x;
  advance(engine, 0.2);
  assert.equal(engine.players[1].x, initialX);
  assert.equal(engine.players[1].y, PHYSICS.standingY);
  assert.equal(engine.snapshot.mode, "local");
});
test("two humans can run and jump simultaneously with identical physics", () => {
  const engine = new GameEngine();
  engine.start("local");
  engine.phase = "playing";
  const initialLeft = engine.players[0].x;
  const initialRight = engine.players[1].x;
  engine.controls.right = true;
  engine.secondControls.left = true;
  engine.queueJump(0);
  engine.queueJump(1);
  advance(engine, 0.2);
  assert(engine.players[0].x > initialLeft + 30);
  assert(engine.players[1].x < initialRight - 30);
  assert.equal(engine.players[0].y, engine.players[1].y);
  assert.equal(engine.players[0].vy, engine.players[1].vy);
  assert.equal(engine.players[0].vx, -engine.players[1].vx);
  engine.pause();
  assert.deepEqual(engine.controls, { left: false, right: false, jump: false });
  assert.deepEqual(engine.secondControls, { left: false, right: false, jump: false });
});
test("Player 2 has an independent buffered jump", () => {
  const engine = new GameEngine();
  engine.start("local");
  engine.phase = "playing";
  engine.queueJump(1);
  advance(engine, 0.03);
  assert.equal(engine.players[0].y, PHYSICS.standingY);
  assert(engine.players[1].y < PHYSICS.standingY - 8);
});
test("Player 2 gets a genuine local victory, including deuce and celebration", () => {
  const engine = new GameEngine();
  const sounds = [];
  let winner = -1;
  let resultMode = "";
  engine.onSound = (sound) => sounds.push(sound);
  engine.onFinish = (result) => {
    winner = result.winner;
    resultMode = result.mode;
  };
  engine.start("local");
  engine.score = [10, 10];
  engine.phase = "playing";
  engine.ball = ball({ x: 70, y: 422, vy: 100 });
  advance(engine, 0.1);
  assert.deepEqual(engine.score, [10, 11]);
  assert.equal(engine.winner, null);
  advance(engine, 2.5);
  engine.ball = ball({ x: 70, y: 422, vy: 100 });
  advance(engine, 1.6);
  assert.equal(engine.phase, "over");
  assert.deepEqual(engine.score, [10, 12]);
  assert.equal(winner, 1);
  assert.equal(resultMode, "local");
  assert(sounds.includes("win") && !sounds.includes("lose"));
  assert(engine.particles.some((particle) => particle.confetti));
  engine.start();
  assert.equal(engine.mode, "local");
  assert.deepEqual(engine.score, [0, 0]);
  engine.start("ai");
  engine.phase = "playing";
  const x = engine.players[1].x;
  advance(engine, 0.2);
  assert.equal(engine.mode, "ai");
  assert(engine.players[1].x < x);
});
console.log(`
${passed} physics checks passed.
`);
for (const difficulty of ["chill", "rally", "ace"]) {
  const engine = new GameEngine(1200, difficulty);
  engine.start();
  for (let frame = 0; frame < 60 * 120 && engine.phase !== "over"; frame++) {
    const target = predictLanding(engine.ball, engine.width);
    const human = engine.players[0];
    engine.controls.left = target.x < human.x - 14;
    engine.controls.right = target.x > human.x + 14;
    engine.tick(1 / 60);
  }
  console.log(`${difficulty}: human ${engine.score[0]} / bot ${engine.score[1]}, best rally ${engine.bestRally}, ${Math.round(engine.seconds)}s played`);
}
