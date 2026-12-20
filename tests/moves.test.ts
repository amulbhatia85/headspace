import assert from 'node:assert/strict';
import { GameEngine, PHYSICS, LESSONS, integrateBall, predictLanding, type Ball, type Side } from '../src/game/engine';

const STEP = PHYSICS.step;
let passed = 0;
function test(name: string, check: () => void) { check(); console.log(`PASS ${name}`); passed++; }
const live = (width = 1200) => {
  const engine = new GameEngine(width);
  engine.start('local');
  engine.phase = 'playing';
  return engine;
};
const put = (engine: GameEngine, values: Partial<Ball>) => { engine.ball = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, ...values }; };
const ticks = (engine: GameEngine, count: number) => { for (let i = 0; i < count; i++) engine.tick(STEP); };

// Put a player in the air under a falling ball, press, and wait for contact.
function smash(width: number, side: Side, x: number, lead: number) {
  const engine = live(width);
  const sounds: string[] = [];
  engine.onSound = (sound) => sounds.push(sound);
  const player = engine.players[side];
  Object.assign(player, { x, y: 290, vy: 0, grounded: false });
  put(engine, { x: x + (side === 0 ? 4 : -4), y: 290 - 45 - lead * 300, vy: 300 });
  engine.queueAction(side);
  for (let i = 0; i < 120 && engine.rally === 0; i++) engine.tick(STEP);
  return { engine, sounds };
}

test('a smash clears the wall and lands in from anywhere, for both sides and courts', () => {
  for (const width of [800, 1200]) for (const side of [0, 1] as const) for (let offset = 50; offset < width / 2 - 45; offset += 20) for (const lead of [0.01, 0.16]) {
    const x = side === 0 ? width / 2 - offset : width / 2 + offset;
    const { engine, sounds } = smash(width, side, x, lead);
    assert(sounds.includes('smash') || sounds.includes('perfect'), `hit at ${x}`);
    const ball = { ...engine.ball };
    for (let i = 0; i < 240 * 3 && ball.y < PHYSICS.floor - 16; i++) integrateBall(ball, width, STEP);
    assert((ball.x < width / 2) === (side === 1), `width ${width}, side ${side}, x ${x}, lead ${lead} landed at ${ball.x}`);
  }
});

test('pressing just before contact is a faster, perfect smash', () => {
  const early = smash(1200, 0, 350, 0.2);
  const late = smash(1200, 0, 350, 0.02);
  assert(early.sounds.includes('smash') && !early.sounds.includes('perfect'));
  assert(late.sounds.includes('perfect'));
  assert(Math.abs(late.engine.ball.vx) > Math.abs(early.engine.ball.vx) + 100);
});

test('a set goes high and stays on your side', () => {
  const engine = live();
  put(engine, { x: 283, y: 300, vy: 200 });
  engine.queueAction(0);
  ticks(engine, 55);
  assert.equal(engine.touches, 1);
  assert(engine.ball.vy < -500);
  const landing = predictLanding(engine.ball, 1200);
  assert(landing.x < 600 && landing.time > 1);
});

test('a dash saves a low ball that running cannot reach, then needs to recharge', () => {
  const attempt = (dash: boolean) => {
    const engine = live();
    engine.players[0].x = 200;
    engine.controls.right = true;
    put(engine, { x: 395, y: 290, vy: 60 });
    if (dash) engine.queueAction(0);
    ticks(engine, 130);
    return engine;
  };
  assert.deepEqual(attempt(false).score, [0, 1]);
  const saved = attempt(true);
  assert.deepEqual(saved.score, [0, 0]);
  assert.equal(saved.rally, 1);
  assert(saved.players[0].dashCooldown > 0);
  saved.queueAction(0);
  ticks(saved, 5);
  assert.equal(saved.players[0].dash, 0);
});

test('a fourth touch is a fault, and crossing the wall resets the count', () => {
  const engine = live();
  for (let touch = 1; touch <= 4; touch++) {
    engine.players[0].hitCooldown = 0;
    engine.players[0].set = 0.2;
    put(engine, { x: engine.players[0].x, y: PHYSICS.standingY - 47, vy: 200 });
    ticks(engine, 8);
    if (touch < 4) { assert.equal(engine.touches, touch); assert.equal(engine.phase, 'playing'); }
  }
  assert.deepEqual(engine.score, [0, 1]);
  assert.equal(engine.fault, true);
  const crossing = live();
  crossing.touches = 2;
  crossing.touchSide = 0;
  put(crossing, { x: 599, y: 200, vx: 500 });
  ticks(crossing, 4);
  assert.equal(crossing.touches, 0);
});

test('big hits freeze the court briefly, and match point slows a last-chance ball', () => {
  const { engine } = smash(1200, 0, 350, 0.02);
  const { x, y } = engine.ball;
  ticks(engine, 6);
  assert.equal(engine.ball.x, x);
  assert.equal(engine.ball.y, y);
  ticks(engine, 40);
  assert(engine.ball.x > x);
  const fall = (score: [number, number]) => {
    const point = live();
    point.score = score;
    put(point, { x: 1000, y: 353, vy: 250 });
    let count = 0;
    while (point.phase === 'playing' && count < 1000) { point.tick(STEP); count++; }
    return count;
  };
  assert(fall([10, 5]) > fall([5, 5]) * 1.4);
  assert.equal(fall([5, 10]), fall([5, 5]), 'Only the match-winning ball slows down');
});

test('the tutorial can be finished on both courts and starts a clean match after', () => {
  for (const width of [800, 1200]) {
    const engine = new GameEngine(width);
    let completed: boolean | null = null;
    engine.onPracticeDone = (value) => { completed = value; };
    engine.startPractice();
    const seen = new Set<number>();
    for (let frame = 0; frame < 60 * 40 && completed === null; frame++) {
      const practice = engine.practice!;
      const player = engine.players[0];
      const ball = engine.ball;
      seen.add(practice.lesson);
      const gap = ball.y - player.y;
      const steer = practice.lesson === 4 && practice.wait > 0 ? 0 : ball.x - player.x;
      engine.controls.right = steer > 8;
      engine.controls.left = steer < -8;
      if (practice.done <= 0 && practice.wait <= 0) {
        if (practice.lesson === 1 && gap > -140 && ball.vy > 0 && player.grounded) engine.queueJump(0);
        if (practice.lesson === 2 && gap > -110 && ball.vy > 0 && player.set <= 0) engine.queueAction(0);
        if (practice.lesson === 3 && ball.vy > 0) {
          if (player.grounded && gap > -190) engine.queueJump(0);
          if (!player.grounded && gap > -75) engine.queueAction(0);
        }
        if (practice.lesson === 5 && player.meter >= 100) engine.usePower(0);
        if (practice.lesson === 4 && player.dashCooldown <= 0 && Math.abs(player.vx) > 200 && steer < 140) engine.queueAction(0);
      }
      engine.tick(1 / 60);
    }
    assert.equal(completed, true, `width ${width} stopped at lesson ${engine.practice?.lesson}`);
    assert.equal(seen.size, LESSONS);
    assert.deepEqual(engine.score, [0, 0]);
    assert.equal(engine.phase, 'ready');
    engine.start('ai');
    assert.equal(engine.phase, 'countdown');
    assert.equal(engine.practice, null);
  }
});

test('the bot uses every move, and harder bots use them more', () => {
  const count = (difficulty: 'chill' | 'ace') => {
    const engine = new GameEngine(1200, difficulty);
    const used: Record<string, number> = {};
    engine.onSound = (sound) => { if (engine.ball.x > 600) used[sound] = (used[sound] ?? 0) + 1; };
    engine.start();
    for (let frame = 0; frame < 60 * 240; frame++) {
      if (engine.phase === 'over') engine.start();
      const landing = predictLanding(engine.ball, 1200);
      engine.controls.left = landing.x < engine.players[0].x - 10;
      engine.controls.right = landing.x > engine.players[0].x + 10;
      engine.tick(1 / 60);
    }
    return used;
  };
  const ace = count('ace');
  const chill = count('chill');
  console.log('     ace', JSON.stringify(ace), '| chill', JSON.stringify(chill));
  assert((ace.smash ?? 0) + (ace.perfect ?? 0) > 0 && ace.set > 0);
  assert((ace.smash ?? 0) + (ace.perfect ?? 0) > (chill.smash ?? 0) + (chill.perfect ?? 0));
});

console.log(`\n${passed} move checks passed.`);
