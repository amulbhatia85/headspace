import assert from 'node:assert/strict';
import { GameEngine, PHYSICS, integrateBall, type Ball, type Side } from '../src/game/engine';
import { createRemoteState, NetworkSession } from '../src/game/network';
import { CHARGE, POWER_IDS, POWER_RULES, type PowerId } from '../src/game/powers';

const STEP = PHYSICS.step;
let passed = 0;
function test(name: string, check: () => void) { check(); console.log(`PASS ${name}`); passed++; }
const live = (power: PowerId = 'fire', width = 1200) => {
  const engine = new GameEngine(width);
  engine.powersOn = true;
  engine.powers = [power, power];
  engine.start('local');
  engine.phase = 'playing';
  engine.players.forEach((player) => { player.meter = 100; });
  engine.ball = { x: width * 0.3, y: 60, vx: 0, vy: -200, angle: 0, spin: 0 };
  return engine;
};
const put = (engine: GameEngine, values: Partial<Ball>) => { engine.ball = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, ...values }; };
const ticks = (engine: GameEngine, count: number) => { for (let i = 0; i < count; i++) engine.tick(STEP); };
const fly = (engine: GameEngine) => {
  const ball = { ...engine.ball };
  for (let i = 0; i < 240 * 4 && ball.y < PHYSICS.floor - PHYSICS.ballRadius; i++) integrateBall(ball, engine.width, STEP);
  return ball.x;
};
const header = (engine: GameEngine, side: Side = 0) => {
  const player = engine.players[side];
  player.hitCooldown = 0;
  put(engine, { x: player.x, y: player.y - engine.headRadius(player) - 17, vy: 250 });
  const before = engine.rally;
  for (let i = 0; i < 30 && engine.rally === before; i++) engine.tick(STEP);
  assert.equal(engine.rally, before + 1);
};

test('hits fill the meter, a full meter is needed, and using it empties it', () => {
  const engine = live();
  engine.players[0].meter = 0;
  assert.equal(engine.usePower(0), false);
  header(engine);
  assert.equal(engine.players[0].meter, CHARGE.head);
  engine.players[0].meter = 100;
  assert.equal(engine.usePower(0), true);
  assert.equal(engine.players[0].meter, 0);
  assert.equal(engine.usePower(0), false);
});

test('Classic mode has no meter and no powers', () => {
  const engine = live();
  engine.powersOn = false;
  engine.players[0].meter = 0;
  header(engine);
  assert.equal(engine.players[0].meter, 0);
  engine.players[0].meter = 100;
  assert.equal(engine.usePower(0), false);
});

test('charge carries between points, resets between matches, and unused powers are refunded', () => {
  const engine = live();
  engine.players[1].meter = 40;
  engine.usePower(0);
  put(engine, { x: 1000, y: 421, vy: 200 });
  ticks(engine, 400);
  assert.equal(engine.phase, 'countdown');
  assert.equal(engine.players[0].meter, POWER_RULES.refund);
  assert.equal(engine.players[1].meter, 40 + CHARGE.conceded);
  engine.start('local');
  assert.deepEqual(engine.snapshot.meters, [0, 0]);
});

test('Fire Smash clears the wall from everywhere, even from the ground', () => {
  for (const width of [800, 1200]) for (const side of [0, 1] as const) for (let offset = 46; offset < width / 2 - 45; offset += 24) {
    const engine = live('fire', width);
    engine.players[side].x = side === 0 ? width / 2 - offset : width / 2 + offset;
    engine.usePower(side);
    header(engine, side);
    assert.equal(engine.ball.mark, 'fire');
    assert((fly(engine) < width / 2) === (side === 1), `width ${width} side ${side} offset ${offset}`);
  }
});

test('a plain header is burned by fire, while a set handles it cleanly', () => {
  const meet = (set: boolean) => {
    const engine = live();
    const player = engine.players[1];
    put(engine, { x: player.x - 46, y: player.y - 12, vx: 800, vy: 60, mark: 'fire' });
    if (set) engine.queueAction(1);
    for (let i = 0; i < 20 && engine.rally === 0; i++) engine.tick(STEP);
    return engine;
  };
  const burned = meet(false);
  assert(burned.players[1].stun > 0);
  assert(burned.ball.vx > 0, 'Pops away from the wall');
  const clean = meet(true);
  assert.equal(clean.players[1].stun, 0);
  assert.equal(clean.ball.mark, null);
});

test('Freeze catches a grounded rival, tapping thaws it sooner, and jumping dodges it', () => {
  const cast = (jump: boolean) => {
    const engine = live('freeze');
    engine.usePower(0);
    const sounds: string[] = [];
    engine.onSound = (sound) => sounds.push(sound);
    for (let i = 0; i < 400 && !sounds.includes('frozen') && !sounds.includes('dodge'); i++) {
      put(engine, { x: 300, y: 100 });
      if (jump && engine.wave && engine.players[1].x - engine.wave.x < 160 && engine.players[1].grounded) engine.queueJump(1);
      engine.tick(STEP);
    }
    return { engine, sounds };
  };
  const caught = cast(false).engine;
  const player = caught.players[1];
  assert(player.frozen > 2.5);
  caught.secondControls.right = true;
  const from = player.x;
  for (let i = 0; i < 60; i++) { put(caught, { x: 300, y: 100 }); caught.tick(STEP); }
  assert(player.x - from < 25);
  const left = player.frozen;
  caught.queueJump(1);
  assert(player.frozen < left - 0.1);
  const dodged = cast(true);
  assert(dodged.sounds.includes('dodge'));
  assert.equal(dodged.engine.players[1].frozen, 0);
});

test('Giant Head reaches further, stays in bounds, and a perfect smash pops it', () => {
  for (const width of [800, 1200]) {
    const engine = live('giant', width);
    engine.usePower(0);
    engine.controls.right = true;
    for (let i = 0; i < 600; i++) { put(engine, { x: width * 0.8, y: 100 }); engine.tick(STEP); }
    assert(engine.players[0].x + engine.headRadius(engine.players[0]) < width / 2 - 8);
  }
  const engine = live('giant');
  engine.usePower(1);
  const player = engine.players[1];
  assert.equal(engine.headRadius(player), PHYSICS.headRadius * POWER_RULES.giantScale);
  put(engine, { x: player.x - 62, y: player.y - 10, vx: 800, mark: 'perfect' });
  ticks(engine, 10);
  assert.equal(player.giant, 0);
});

test('Curve Ball bends short or deep and never returns over the wall', () => {
  for (const width of [800, 1200]) for (const side of [0, 1] as const) for (const x of [0.12, 0.25, 0.4]) {
    const land = (deep: boolean) => {
      const engine = live('curve', width);
      engine.players[side].x = side === 0 ? width * x : width * (1 - x);
      engine.usePower(side);
      if (deep) { if (side === 0) engine.controls.right = true; else engine.secondControls.left = true; }
      header(engine, side);
      const landing = fly(engine);
      return side === 0 ? landing - width / 2 : width / 2 - landing;
    };
    const short = land(false);
    assert(short > 0, `width ${width} side ${side} x ${x}: ${short}`);
    assert(short < 260);
    const deep = land(true);
    assert(deep > 0);
    if (width === 1200) assert(deep > short + 100, `deep ${deep}, short ${short}`);
  }
});

test('Shield saves the ball, each save drains it, and a perfect smash breaks through', () => {
  const drop = (mark: 'perfect' | null) => {
    const engine = live('shield');
    engine.usePower(0);
    engine.touches = 3;
    engine.touchSide = 0;
    put(engine, { x: 80, y: 418, vy: 300, mark });
    ticks(engine, 4);
    return engine;
  };
  const saved = drop(null);
  assert.deepEqual(saved.score, [0, 0]);
  assert(saved.ball.vy < -500);
  assert(saved.players[0].shield > 6 && saved.players[0].shield <= 7);
  assert.equal(saved.touches, 0);
  for (let i = 0; i < 2; i++) { put(saved, { x: 80, y: 418, vy: 300 }); ticks(saved, 4); }
  assert.deepEqual(saved.score, [0, 0]);
  assert.equal(saved.players[0].shield, 0);
  put(saved, { x: 80, y: 418, vy: 300 });
  ticks(saved, 4);
  assert.deepEqual(saved.score, [0, 1]);
  assert.deepEqual(drop('perfect').score, [0, 1]);
});

test('Low Gravity floats its owner and the ball over their half only', () => {
  const engine = live('gravity');
  engine.usePower(0);
  engine.queueJump(0);
  engine.queueJump(1);
  const top = [500, 500];
  for (let i = 0; i < 260; i++) {
    put(engine, { x: 600, y: 60 });
    engine.tick(STEP);
    engine.players.forEach((player, side) => { top[side] = Math.min(top[side], player.y); });
  }
  const normal = PHYSICS.standingY - PHYSICS.jump ** 2 / (2 * PHYSICS.gravity);
  assert(Math.abs(top[1] - normal) < 6 && top[0] < normal - 60);
  const fall = (x: number) => { put(engine, { x, y: 100 }); ticks(engine, 60); return engine.ball.vy; };
  const [light, heavy] = [fall(450), fall(760)];
  assert(light < heavy * 0.7, `${light} ${heavy}`);
});

test('the bot picks and uses powers, and they never leak into the next point', () => {
  for (const id of POWER_IDS) {
    const engine = new GameEngine(1200, 'ace');
    engine.powersOn = true;
    engine.start('ai');
    engine.powers[1] = id;
    let used = 0;
    engine.onSound = (sound) => { if (sound === id) used++; };
    for (let frame = 0; frame < 60 * 400 && used === 0; frame++) {
      if (engine.phase === 'over') { engine.start(); engine.powers[1] = id; }
      const p = engine.players[0];
      engine.controls.left = engine.ball.x < p.x - 10;
      engine.controls.right = engine.ball.x > p.x + 10;
      engine.tick(1 / 60);
    }
    assert(used > 0, id);
    for (let i = 0; i < 60 * 60 && engine.phase !== 'countdown'; i++) engine.tick(1 / 60);
    if (engine.phase === 'countdown') assert(engine.players.every((p) => !p.giant && !p.shield && !p.frozen && !p.armed) && !engine.wave && !engine.floating);
  }
});

test('the online guest mirrors every power, and bad values are cleaned', () => {
  const events: any[] = [];
  const session: any = new NetworkSession({ onInfo: () => {}, onEvent: (event) => events.push(event) });
  session.info = { ...session.info, role: 'guest', status: 'connected' };
  const host = live('gravity');
  host.usePower(0);
  Object.assign(host.players[1], { giant: 3, shield: 2, frozen: 1 });
  host.wave = { x: 500, side: 0 };
  const guest = new GameEngine(1200);
  guest.start('online');
  guest.replication = true;
  session.receive({ type: 'state', state: JSON.parse(JSON.stringify(createRemoteState(host))) });
  guest.applyRemoteState(events.pop().state);
  guest.tick(1 / 60);
  assert.equal(guest.players[1].giant, 3);
  assert.equal(guest.floating > 5, true);
  assert.equal(guest.snapshot.powersOn, true);
  assert.deepEqual(guest.snapshot.powers, ['gravity', 'gravity']);
  const bad = JSON.parse(JSON.stringify(createRemoteState(host)));
  bad.powers = ['nuke', 7]; bad.wave = { x: 'no' }; bad.players[0].meter = 1e9; bad.players[0].giant = 'big'; bad.ball.mark = 'x';
  session.receive({ type: 'state', state: bad });
  const { state } = events.pop();
  assert.deepEqual(state.powers, ['fire', 'fire']);
  assert.equal(state.wave, null);
  assert.equal(state.players[0].meter, 100);
  assert.equal(state.players[0].giant, 0);
  assert.equal(state.ball.mark, null);
});

console.log(`\n${passed} power checks passed.`);
