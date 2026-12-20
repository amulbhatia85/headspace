import assert from 'node:assert/strict';
import { GameEngine, PHYSICS, integrateBall, predictLanding, type Ball, type Player, type Difficulty } from '../src/game/engine';

const ball = (values: Partial<Ball> = {}): Ball => ({ x: 200, y: 180, vx: 0, vy: 0, angle: 0, spin: 0, ...values });
const advance = (engine: GameEngine, seconds: number) => {
  for (let i = 0; i < Math.ceil(seconds * 240); i++) engine.tick(1 / 240);
};
let passed = 0;
function test(name: string, check: () => void) {
  check();
  console.log(`PASS ${name}`);
  passed++;
}

test('gravity, velocity and rotation advance together', () => {
  const b = ball({ vx: 100, spin: 3 });
  integrateBall(b, 1200, 1 / 240);
  assert(b.x > 200 && b.y > 180 && b.vy > 0 && b.angle > 0);
});

test('wall sides reflect the ball without tunneling', () => {
  const left = ball({ x: 575, y: 360, vx: 920, vy: 0 });
  integrateBall(left, 1200, 1 / 240);
  assert(left.vx < 0 && left.x <= 576);
  const right = ball({ x: 625, y: 360, vx: -920, vy: 0 });
  integrateBall(right, 1200, 1 / 240);
  assert(right.vx > 0 && right.x >= 624);
});

test('wall top and corners have different physical normals', () => {
  const top = ball({ x: 600, y: 305, vy: 700 });
  integrateBall(top, 1200, 1 / 240);
  assert(top.vy < 0 && top.y <= 306);
  const corner = ball({ x: 582, y: 311, vx: 300, vy: 300 });
  integrateBall(corner, 1200, 1 / 240);
  assert(corner.vx < 0 && corner.vy < 0);
  assert(Math.hypot(corner.x - 592, corner.y - 322) >= 16);
});

test('the ball stays outside solid wall geometry at maximum speed', () => {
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

test('heading is contact-based and the first rally starts in three seconds', () => {
  const engine = new GameEngine();
  engine.start();
  advance(engine, 2.5);
  assert(engine.bestRally >= 1);
  assert(engine.ball.vx > 0);
});

test('a close-range header cannot push the ball through the wall', () => {
  const engine = new GameEngine();
  engine.start();
  engine.phase = 'playing';
  engine.players[0].x = 555;
  engine.ball = ball({ x: 576, y: PHYSICS.standingY - 5, vx: -100, vy: 30 });
  for (let i = 0; i < 60; i++) {
    engine.tick(1 / 240);
    const closestX = Math.max(592, Math.min(608, engine.ball.x));
    const closestY = Math.max(322, Math.min(458, engine.ball.y));
    assert(Math.hypot(engine.ball.x - closestX, engine.ball.y - closestY) >= 15.99);
    assert(Math.hypot(engine.ball.vx, engine.ball.vy) <= PHYSICS.maxBallSpeed + 0.001);
  }
});

test('human and bot share movement and jump limits', () => {
  const engine = new GameEngine();
  const drive = engine as unknown as { movePlayer: (p: Player, direction: number, jump: boolean, dt: number) => void };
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

test('a jump tap between rendered frames is buffered, including before landing', () => {
  const engine = new GameEngine();
  engine.start();
  engine.phase = 'playing';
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

test('fixed-step outcomes agree at 60 Hz and 144 Hz', () => {
  const random = Math.random;
  Math.random = () => 0.5;
  try {
    const play = (hz: number) => {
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
  } finally { Math.random = random; }
});

test('pause freezes the simulation and resume preserves it', () => {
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

test('a ground hit gives exactly one point to the opposing side', () => {
  const engine = new GameEngine();
  engine.start();
  engine.phase = 'playing';
  engine.ball = ball({ x: 70, y: PHYSICS.floor - 16, vy: 100 });
  advance(engine, 0.5);
  assert.deepEqual(engine.score, [0, 1]);
  assert.equal(engine.phase, 'point');
  advance(engine, 2.2);
  assert.equal(engine.phase, 'playing');
  assert.deepEqual(engine.score, [0, 1]);
});

test('11 requires a two-point lead, and a finished match fires once', () => {
  const engine = new GameEngine();
  let finished = 0;
  engine.onFinish = () => { finished++; };
  engine.start();
  engine.score = [10, 10];
  engine.phase = 'playing';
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
  assert.equal(engine.phase, 'over');
  assert.equal(finished, 1);
  engine.start();
  assert.deepEqual(engine.score, [0, 0]);
  assert.equal(engine.phase, 'countdown');
});

test('AI forecasting uses live gravity and respects the wall', () => {
  const b = ball({ x: 570, y: 350, vx: 300, vy: 40 });
  const forecast = predictLanding(b, 1200);
  assert(forecast.x < 600);
  assert.equal(b.x, 570);
});

test('mobile court and desktop court remain finite during long play', () => {
  for (const width of [800, 1200]) {
    const engine = new GameEngine(width, 'ace');
    engine.start();
    for (let frame = 0; frame < 60 * 90; frame++) {
      if (engine.phase === 'over') engine.start();
      const target = predictLanding(engine.ball, width);
      engine.controls.left = target.x < engine.players[0].x - 10;
      engine.controls.right = target.x > engine.players[0].x + 10;
      engine.controls.jump = false;
      engine.tick(1 / 60);
      assert(Number.isFinite(engine.ball.x) && Number.isFinite(engine.ball.y));
      assert(engine.players[0].x < width / 2 - 28);
      assert(engine.players[1].x > width / 2 + 28);
      assert(engine.players.every((p) => Math.abs(p.vx) <= PHYSICS.dashSpeed));
    }
  }
});

test('local mode never activates the AI controller', () => {
  const engine = new GameEngine(1200, 'ace');
  engine.start('local');
  engine.phase = 'playing';
  engine.ball = ball({ x: 1100, y: 160, vy: 0 });
  const initialX = engine.players[1].x;
  advance(engine, 0.2);
  assert.equal(engine.players[1].x, initialX);
  assert.equal(engine.players[1].y, PHYSICS.standingY);
  assert.equal(engine.snapshot.mode, 'local');
});

test('two humans can run and jump simultaneously with identical physics', () => {
  const engine = new GameEngine();
  engine.start('local');
  engine.phase = 'playing';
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

test('Player 2 has an independent buffered jump', () => {
  const engine = new GameEngine();
  engine.start('local');
  engine.phase = 'playing';
  engine.queueJump(1);
  advance(engine, 0.03);
  assert.equal(engine.players[0].y, PHYSICS.standingY);
  assert(engine.players[1].y < PHYSICS.standingY - 8);
});

test('Player 2 gets a genuine local victory, including deuce and celebration', () => {
  const engine = new GameEngine();
  const sounds: string[] = [];
  let winner = -1;
  let resultMode = '';
  engine.onSound = (sound) => sounds.push(sound);
  engine.onFinish = (result) => { winner = result.winner; resultMode = result.mode; };
  engine.start('local');
  engine.score = [10, 10];
  engine.phase = 'playing';
  engine.ball = ball({ x: 70, y: 422, vy: 100 });
  advance(engine, 0.1);
  assert.deepEqual(engine.score, [10, 11]);
  assert.equal(engine.winner, null);
  advance(engine, 2.5);
  engine.ball = ball({ x: 70, y: 422, vy: 100 });
  advance(engine, 1.6);
  assert.equal(engine.phase, 'over');
  assert.deepEqual(engine.score, [10, 12]);
  assert.equal(winner, 1);
  assert.equal(resultMode, 'local');
  assert(sounds.includes('win') && !sounds.includes('lose'));
  assert(engine.particles.some((particle) => particle.confetti));
  engine.start();
  assert.equal(engine.mode, 'local');
  assert.deepEqual(engine.score, [0, 0]);
  engine.start('ai');
  engine.phase = 'playing';
  const x = engine.players[1].x;
  advance(engine, 0.2);
  assert.equal(engine.mode, 'ai');
  assert(engine.players[1].x < x);
});

console.log(`\n${passed} physics checks passed.\n`);

for (const difficulty of ['chill', 'rally', 'ace'] as Difficulty[]) {
  const engine = new GameEngine(1200, difficulty);
  engine.start();
  for (let frame = 0; frame < 60 * 120 && engine.phase !== 'over'; frame++) {
    const target = predictLanding(engine.ball, engine.width);
    const human = engine.players[0];
    engine.controls.left = target.x < human.x - 14;
    engine.controls.right = target.x > human.x + 14;
    engine.tick(1 / 60);
  }
  console.log(`${difficulty}: human ${engine.score[0]} / bot ${engine.score[1]}, best rally ${engine.bestRally}, ${Math.round(engine.seconds)}s played`);
}