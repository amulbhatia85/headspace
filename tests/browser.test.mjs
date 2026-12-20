import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

await mkdir('.test-artifacts', { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
page.on('pageerror', (error) => errors.push(error.message));

// Read the real controller from React for deterministic end-state tests.
// No test-only hooks or alternate simulation are shipped in the application.
async function engineTask(target, action, argument) {
  return target.evaluate(({ action, argument }) => {
    const element = document.querySelector('.game-panel');
    const key = Object.keys(element).find((name) => name.startsWith('__reactFiber$'));
    let fiber = element[key];
    while (fiber && !fiber.memoizedProps?.engine) fiber = fiber.return;
    if (!fiber) throw new Error('Game controller not found');
    const engine = fiber.memoizedProps.engine;
    if (action === 'read') return {
      phase: engine.phase, ball: { ...engine.ball }, player: { ...engine.players[0] },
      mode: engine.mode, secondPlayer: { ...engine.players[1] }, secondControls: { ...engine.secondControls },
      score: [...engine.score], rally: engine.rally, bestRally: engine.bestRally,
      difficulty: engine.difficulty, seconds: engine.seconds, controls: { ...engine.controls },
    };
    if (action === 'point') {
      engine.phase = 'playing';
      engine.ball.x = argument === 'human' ? engine.width - 70 : 70;
      engine.ball.y = 422;
      engine.ball.vx = 0;
      engine.ball.vy = 100;
      engine.tick(1 / 60);
    }
    if (action === 'advance') {
      for (let i = 0; i < argument * 60; i++) engine.tick(1 / 60);
    }
    if (action === 'deuce') engine.score = [10, 10];
  }, { action, argument });
}

try {
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await expect(page.getByRole('heading', { name: 'A little friendly competition.' })).toBeVisible();
  await expect(page.getByRole('button', { name: "Let's play" })).toBeVisible();
  await page.screenshot({ path: '.test-artifacts/desktop-start.png', fullPage: true });

  await page.getByRole('button', { name: 'Ace', exact: true }).click();
  assert.equal((await engineTask(page, 'read')).difficulty, 'ace');
  await page.getByRole('button', { name: 'Chill', exact: true }).click();
  await page.getByRole('button', { name: 'Rally', exact: true }).click();
  await page.getByRole('button', { name: 'Turn sound off' }).click();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('headspace.settings.v1')).sound), false);
  await page.getByRole('button', { name: 'Turn sound on' }).click();

  await page.getByRole('button', { name: 'How to play', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Use your head.' })).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.test-artifacts/help.png', fullPage: true });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('button', { name: 'Leaderboard', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your first great game awaits.' })).toBeVisible();
  await page.getByLabel('Filter matches').selectOption('ace');
  await page.getByRole('button', { name: 'Close dialog' }).click();

  await page.getByRole('button', { name: "Let's play" }).click();
  await expect(page.getByRole('heading', { name: "Who's on the other side?" })).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.test-artifacts/mode-choice.png', fullPage: true });
  await page.getByRole('button', { name: 'Play against AI', exact: true }).click();
  await expect(page.locator('.arena')).toHaveClass(/phase-countdown/);
  await page.waitForTimeout(1550);
  await expect(page.locator('.arena')).toHaveClass(/phase-playing/);
  const beforeMove = await engineTask(page, 'read');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(180);
  await page.keyboard.up('ArrowRight');
  const afterMove = await engineTask(page, 'read');
  assert(afterMove.player.x > beforeMove.player.x + 20, 'Keyboard movement moves the human');
  await page.keyboard.down('Space');
  await page.waitForTimeout(120);
  await page.keyboard.up('Space');
  assert((await engineTask(page, 'read')).player.y < 370, 'Keyboard jumping lifts the head');
  await page.screenshot({ path: '.test-artifacts/desktop-playing.png', fullPage: true });

  await page.getByRole('button', { name: 'Turn sound off' }).click();
  await page.keyboard.down('Space');
  assert.equal((await engineTask(page, 'read')).controls.jump, true, 'Jump still works after using a game toolbar button');
  await page.keyboard.up('Space');
  await page.getByRole('button', { name: 'Turn sound on' }).click();

  await page.keyboard.press('p');
  await expect(page.getByRole('heading', { name: 'Take a breather.' })).toBeVisible();
  const paused = await engineTask(page, 'read');
  await page.waitForTimeout(250);
  assert.deepEqual((await engineTask(page, 'read')).ball, paused.ball);
  await page.screenshot({ path: '.test-artifacts/paused.png', fullPage: true });
  await page.getByRole('button', { name: 'Back to the court', exact: true }).click();
  await expect(page.locator('.arena')).toHaveClass(/phase-playing|phase-point/);

  await page.getByRole('button', { name: 'How to play', exact: true }).click();
  assert.equal((await engineTask(page, 'read')).phase, 'paused');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  assert.notEqual((await engineTask(page, 'read')).phase, 'paused');

  await page.keyboard.press('r');
  assert.deepEqual((await engineTask(page, 'read')).score, [0, 0]);
  await page.getByRole('button', { name: 'Enter fullscreen' }).click();
  await expect(page.getByRole('button', { name: 'Exit fullscreen' })).toBeVisible();
  await page.getByRole('button', { name: 'Exit fullscreen' }).click();

  await engineTask(page, 'deuce');
  await engineTask(page, 'point', 'human');
  assert.deepEqual((await engineTask(page, 'read')).score, [11, 10]);
  await engineTask(page, 'advance', 2.6);
  assert.notEqual((await engineTask(page, 'read')).phase, 'over');
  await engineTask(page, 'point', 'human');
  await engineTask(page, 'advance', 2);
  await expect(page.getByRole('heading', { name: "That's a win." })).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: '.test-artifacts/win.png', fullPage: true });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('headspace.matches.v1')));
  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0].score, [12, 10]);
  assert.equal(saved[0].won, true);
  await page.getByRole('button', { name: 'View leaderboard' }).click();
  await page.getByLabel('Filter matches').selectOption('all');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.test-artifacts/leaderboard.png', fullPage: true });
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Leaderboard', exact: true }).click();
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Play against AI', exact: true }).click();
  await expect(page.locator('.arena')).toHaveClass(/phase-countdown/);

  const frameStats = await page.evaluate(() => new Promise((resolve) => {
    const frames = [];
    let last = performance.now();
    const sample = (time) => {
      frames.push(time - last);
      last = time;
      if (frames.length < 90) requestAnimationFrame(sample);
      else {
        const stable = frames.slice(5).sort((a, b) => a - b);
        resolve({ medianMs: stable[Math.floor(stable.length / 2)], p95Ms: stable[Math.floor(stable.length * 0.95)], frames: stable.length });
      }
    };
    requestAnimationFrame(sample);
  }));
  console.log('Desktop frame timing:', frameStats);

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const mobile = await context.newPage();
  mobile.on('pageerror', (error) => errors.push(error.message));
  await mobile.goto('http://localhost:5173', { waitUntil: 'networkidle' });
  await mobile.waitForTimeout(700);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390);
  await expect(mobile.getByRole('button', { name: 'How to play', exact: true })).toBeVisible();
  await mobile.screenshot({ path: '.test-artifacts/mobile-start.png', fullPage: true });
  await mobile.getByRole('button', { name: "Let's play" }).tap();
  await mobile.getByRole('button', { name: 'Play against AI', exact: true }).tap();
  await mobile.waitForTimeout(1550);
  const startPosition = (await engineTask(mobile, 'read')).player.x;
  const right = mobile.getByRole('button', { name: 'Move right', exact: true });
  const jump = mobile.getByRole('button', { name: 'Jump and head the ball', exact: true });
  const rightBox = await right.boundingBox();
  const jumpBox = await jump.boundingBox();
  const session = await context.newCDPSession(mobile);
  const points = [
    { x: rightBox.x + rightBox.width / 2, y: rightBox.y + rightBox.height / 2, id: 1 },
    { x: jumpBox.x + jumpBox.width / 2, y: jumpBox.y + jumpBox.height / 2, id: 2 },
  ];
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
  await mobile.waitForTimeout(180);
  const touching = await engineTask(mobile, 'read');
  assert(touching.player.x > startPosition + 20, 'Touch movement works');
  assert(touching.player.y < 370, 'Multi-touch jump works simultaneously');
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const released = await engineTask(mobile, 'read');
  assert.equal(released.controls.right, false);
  assert.equal(released.controls.jump, false);
  await mobile.screenshot({ path: '.test-artifacts/mobile-playing.png', fullPage: true });

  await mobile.getByRole('button', { name: 'Pause game', exact: true }).tap();
  await expect(mobile.getByRole('heading', { name: 'Take a breather.' })).toBeVisible();
  await mobile.screenshot({ path: '.test-artifacts/mobile-paused.png', fullPage: true });
  await mobile.getByRole('button', { name: 'Back to the court', exact: true }).tap();
  await mobile.setViewportSize({ width: 844, height: 390 });
  await mobile.getByRole('button', { name: 'Enter fullscreen' }).tap();
  await mobile.waitForTimeout(200);
  await mobile.screenshot({ path: '.test-artifacts/mobile-landscape.png', fullPage: true });
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 844);

  await engineTask(mobile, 'deuce');
  await engineTask(mobile, 'point', 'bot');
  await engineTask(mobile, 'advance', 2.6);
  await engineTask(mobile, 'point', 'bot');
  await engineTask(mobile, 'advance', 2);
  await expect(mobile.getByRole('heading', { name: 'One more round?' })).toBeVisible();
  await mobile.getByRole('button', { name: 'Play again', exact: true }).tap();
  assert.deepEqual((await engineTask(mobile, 'read')).score, [0, 0]);
  await mobile.getByRole('button', { name: 'Exit fullscreen' }).tap();
  await mobile.setViewportSize({ width: 320, height: 740 });
  await mobile.getByRole('button', { name: 'Leaderboard', exact: true }).tap();
  await expect(mobile.locator('tbody tr')).toHaveCount(1);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 320);
  await mobile.waitForTimeout(350);
  await mobile.screenshot({ path: '.test-artifacts/mobile-leaderboard.png', fullPage: true });

  await page.bringToFront();
  await page.getByRole('button', { name: 'Change mode', exact: true }).click();
  await page.getByRole('button', { name: 'Play two players', exact: true }).click();
  await expect(page.locator('.arena')).toHaveClass(/phase-countdown/);
  assert.equal((await engineTask(page, 'read')).mode, 'local');
  await expect(page.locator('.score-player.human b')).toHaveText('PLAYER 1');
  await expect(page.locator('.score-player.bot b')).toHaveText('PLAYER 2');
  await expect(page.getByRole('button', { name: 'Ace', exact: true })).toHaveCount(0);
  await expect(page.locator('.arena')).toHaveClass(/phase-playing/);
  const localStart = await engineTask(page, 'read');
  await page.waitForTimeout(120);
  assert.equal((await engineTask(page, 'read')).secondPlayer.x, localStart.secondPlayer.x, 'No AI movement in local mode');
  await page.keyboard.down('d');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(180);
  let both = await engineTask(page, 'read');
  assert(both.player.x > localStart.player.x + 20);
  assert(both.secondPlayer.x < localStart.secondPlayer.x - 20);
  await page.keyboard.up('d');
  both = await engineTask(page, 'read');
  assert.equal(both.controls.right, false);
  assert.equal(both.secondControls.left, true, 'Releasing P1 leaves P2 controls alone');
  await page.keyboard.down('w');
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(120);
  both = await engineTask(page, 'read');
  assert(both.player.y < 370 && both.secondPlayer.y < 370, 'Both humans jump simultaneously');
  await page.keyboard.up('ArrowUp');
  assert.equal((await engineTask(page, 'read')).controls.jump, true);
  await page.keyboard.up('w');
  await page.keyboard.up('ArrowLeft');
  await page.screenshot({ path: '.test-artifacts/two-player-desktop.png', fullPage: true });
  await page.keyboard.press('p');
  both = await engineTask(page, 'read');
  assert.deepEqual(both.controls, { left: false, right: false, jump: false });
  assert.deepEqual(both.secondControls, { left: false, right: false, jump: false });
  await page.keyboard.press('p');

  const scoreBeforeCancel = (await engineTask(page, 'read')).score;
  await page.getByRole('button', { name: 'Change mode', exact: true }).click();
  assert.equal((await engineTask(page, 'read')).phase, 'paused');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  assert.notEqual((await engineTask(page, 'read')).phase, 'paused');
  assert.deepEqual((await engineTask(page, 'read')).score, scoreBeforeCancel);

  await engineTask(page, 'deuce');
  await engineTask(page, 'point', 'bot');
  await engineTask(page, 'advance', 2.6);
  await engineTask(page, 'point', 'bot');
  await engineTask(page, 'advance', 2);
  await expect(page.getByRole('heading', { name: 'Player 2 wins!' })).toBeVisible();
  const localRecord = await page.evaluate(() => JSON.parse(localStorage.getItem('headspace.matches.v1')).find((record) => record.mode === 'local'));
  assert.equal(localRecord.winner, 1);
  assert.deepEqual(localRecord.score, [10, 12]);
  assert.equal(localRecord.points, 2200 + localRecord.bestRally * 25);
  await page.waitForTimeout(350);
  await page.screenshot({ path: '.test-artifacts/player-two-wins.png', fullPage: true });
  await page.getByRole('button', { name: 'View leaderboard' }).click();
  await page.getByLabel('Filter matches').selectOption('local');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(page.locator('tbody')).toContainText('P2 WINS');
  await page.getByLabel('Filter matches').selectOption('rally');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Play again', exact: true }).click();
  assert.equal((await engineTask(page, 'read')).mode, 'local');
  assert.deepEqual((await engineTask(page, 'read')).score, [0, 0]);
  await page.getByRole('button', { name: 'Change mode', exact: true }).click();
  await page.getByRole('button', { name: 'Play against AI', exact: true }).click();
  assert.equal((await engineTask(page, 'read')).mode, 'ai');
  await expect(page.locator('.score-player.bot b')).toHaveText('THE BOT');
  await expect(page.getByRole('button', { name: 'Rally', exact: true })).toBeVisible();

  await mobile.bringToFront();
  await mobile.getByRole('button', { name: 'Close dialog' }).tap();
  await mobile.setViewportSize({ width: 390, height: 844 });
  await mobile.getByRole('button', { name: 'Change mode', exact: true }).tap();
  await mobile.waitForTimeout(350);
  await mobile.screenshot({ path: '.test-artifacts/mobile-mode-choice.png', fullPage: true });
  await mobile.getByRole('button', { name: 'Play two players', exact: true }).tap();
  await expect(mobile.locator('.arena')).toHaveClass(/phase-playing/);
  const beforeTouches = await engineTask(mobile, 'read');
  const touchLabels = ['Player 1 move right', 'Player 1 jump', 'Player 2 move left', 'Player 2 jump'];
  const fourTouches = [];
  for (let i = 0; i < touchLabels.length; i++) {
    const bounds = await mobile.getByRole('button', { name: touchLabels[i], exact: true }).boundingBox();
    fourTouches.push({ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2, id: i + 1 });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fourTouches });
  await mobile.waitForTimeout(180);
  const fourHeld = await engineTask(mobile, 'read');
  assert(fourHeld.player.x > beforeTouches.player.x + 20);
  assert(fourHeld.secondPlayer.x < beforeTouches.secondPlayer.x - 20);
  assert(fourHeld.player.y < 370 && fourHeld.secondPlayer.y < 370);
  await mobile.keyboard.press('ArrowLeft');
  const mixed = await engineTask(mobile, 'read');
  assert(mixed.controls.right && mixed.secondControls.left, 'Keyboard release preserves both touch controllers');
  await mobile.screenshot({ path: '.test-artifacts/two-player-mobile.png', fullPage: true });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const endTouches = await engineTask(mobile, 'read');
  assert.deepEqual(endTouches.controls, { left: false, right: false, jump: false });
  assert.deepEqual(endTouches.secondControls, { left: false, right: false, jump: false });
  await mobile.setViewportSize({ width: 320, height: 740 });
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 320);
  await mobile.getByRole('button', { name: 'Pause game', exact: true }).tap();
  await mobile.screenshot({ path: '.test-artifacts/two-player-small.png', fullPage: true });
  await mobile.reload({ waitUntil: 'networkidle' });
  assert.equal((await engineTask(mobile, 'read')).mode, 'local');
  await mobile.getByRole('button', { name: "Let's play" }).tap();
  await expect(mobile.getByRole('button', { name: 'Play against AI', exact: true })).toBeVisible();
  await expect(mobile.getByRole('button', { name: 'Play two players', exact: true })).toBeVisible();

  assert.deepEqual(errors, []);
  console.log('PASS Desktop controls, difficulty, audio settings, pause/resume, instructions, restart and fullscreen');
  console.log('PASS Deuce, victory, saved leaderboard, filtering and reload persistence');
  console.log('PASS Mobile layout, simultaneous multi-touch, input release, pause and landscape fullscreen');
  console.log('PASS Loss state, instant mobile rematch, and narrow-screen leaderboard');
  console.log('PASS Mode choice, independent two-player keyboard input, pause, switching and rematches');
  console.log('PASS Player 2 victory, correct local scoring, filters and saved mode');
  console.log('PASS Four-finger mobile play, mixed inputs, 320px layout and mode prompt after reload');
  console.log('PASS No browser runtime errors');
} finally {
  await browser.close();
}