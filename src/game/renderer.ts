import { GameEngine, PHYSICS, type Player } from './engine';
import { POWER_RULES, POWERS } from './powers';

const TAU = Math.PI * 2;
const COLORS = { sky: '#f1f2e5', ink: '#304e3e', cream: '#f8efcf' };

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#fafbf1';
  ctx.beginPath();
  ctx.moveTo(-48, 10);
  ctx.bezierCurveTo(-58, -2, -41, -16, -25, -12);
  ctx.bezierCurveTo(-19, -39, 18, -40, 26, -17);
  ctx.bezierCurveTo(47, -22, 64, -5, 57, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function tree(ctx: CanvasRenderingContext2D, x: number, ground: number, scale: number, dark = false) {
  ctx.save();
  ctx.translate(x, ground);
  ctx.scale(scale, scale);
  const foliage = dark ? '#a2ba8e' : '#bbcda3';
  ctx.fillStyle = foliage;
  ctx.beginPath();
  ctx.moveTo(-47, -43);
  ctx.bezierCurveTo(-71, -66, -53, -99, -39, -105);
  ctx.bezierCurveTo(-53, -133, -25, -156, -3, -152);
  ctx.bezierCurveTo(18, -166, 50, -141, 42, -116);
  ctx.bezierCurveTo(70, -103, 68, -67, 47, -51);
  ctx.bezierCurveTo(27, -32, -17, -30, -47, -43);
  ctx.fill();
  ctx.strokeStyle = dark ? '#819974' : '#a0b58d';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -119);
  ctx.moveTo(0, -55);
  ctx.lineTo(-25, -80);
  ctx.moveTo(0, -83);
  ctx.lineTo(22, -106);
  ctx.stroke();
  ctx.restore();
}

function drawSkyMotion(ctx: CanvasRenderingContext2D, width: number, time: number, reducedMotion: boolean) {
  const sunX = width * 0.849;
  const sunY = 166;
  ellipse(ctx, sunX, sunY, 33, 33, '#edcf83');
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(reducedMotion ? 0 : time * 0.018);
  ctx.strokeStyle = '#dfc888';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 43, Math.sin(angle) * 43);
    ctx.lineTo(Math.cos(angle) * 49, Math.sin(angle) * 49);
    ctx.stroke();
  }
  ctx.restore();
  const drift = reducedMotion ? 0 : Math.sin(time * 0.08) * 14;
  cloud(ctx, width * 0.14 + drift, 166, 0.85);
  cloud(ctx, width * 0.72 - drift, 126, 0.58);
}

function drawLandscape(ctx: CanvasRenderingContext2D, width: number) {
  ctx.fillStyle = COLORS.sky;
  ctx.fillRect(0, -500, width, 1100);
  cloud(ctx, width * 0.98, 246, 0.9);

  ctx.fillStyle = '#e3e8cd';
  ctx.beginPath();
  ctx.moveTo(0, 301);
  ctx.bezierCurveTo(width * 0.15, 221, width * 0.23, 281, width * 0.4, 318);
  ctx.bezierCurveTo(width * 0.63, 354, width * 0.74, 252, width, 276);
  ctx.lineTo(width, 406);
  ctx.lineTo(0, 406);
  ctx.fill();

  ctx.fillStyle = '#d4dfb9';
  ctx.beginPath();
  ctx.moveTo(0, 333);
  ctx.bezierCurveTo(width * 0.22, 294, width * 0.32, 366, width * 0.52, 339);
  ctx.bezierCurveTo(width * 0.78, 282, width * 0.85, 319, width, 334);
  ctx.lineTo(width, 401);
  ctx.lineTo(0, 401);
  ctx.fill();

  tree(ctx, width * 0.053, 382, 1.05, true);
  tree(ctx, width * 0.123, 371, 0.68);
  tree(ctx, width * 0.944, 380, 1.19, true);
  tree(ctx, width * 0.875, 376, 0.7);

  ctx.strokeStyle = '#b3c29a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 344);
  ctx.lineTo(width, 344);
  ctx.moveTo(0, 374);
  ctx.lineTo(width, 374);
  for (let x = 28; x < width; x += 62) {
    ctx.moveTo(x, 339);
    ctx.lineTo(x, 385);
  }
  ctx.stroke();
  ctx.strokeStyle = '#c2cdaa';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  for (let x = 0; x < width; x += 15.5) {
    ctx.moveTo(x, 345);
    ctx.lineTo(x + 30, 374);
    ctx.moveTo(x, 374);
    ctx.lineTo(x + 30, 345);
  }
  ctx.stroke();

  ctx.fillStyle = '#e1b18a';
  ctx.fillRect(0, 386, width, 180);
  ctx.fillStyle = '#e7bc96';
  ctx.fillRect(0, 438, width, 100);
  ctx.fillStyle = '#d5a67e';
  ctx.fillRect(0, 383, width, 4);
  ctx.strokeStyle = '#f5dfbc';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(52, 401);
  ctx.lineTo(width - 52, 401);
  ctx.lineTo(width - 17, 496);
  ctx.lineTo(17, 496);
  ctx.closePath();
  ctx.moveTo(width / 2, 402);
  ctx.lineTo(width / 2, 520);
  ctx.moveTo(0, 455);
  ctx.lineTo(width, 455);
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(width / 2, 450, width * 0.103, 29, 0, 0, TAU);
  ctx.stroke();

  // Sparse, deterministic flecks give the clay a quiet paper-like texture.
  ctx.fillStyle = '#c8957133';
  for (let i = 0; i < 150; i++) {
    const x = ((i * 137.508 + 36) % width);
    const y = 390 + ((i * 43.7) % 130);
    ctx.fillRect(x, y, i % 3 === 0 ? 2 : 1, 1);
  }

  ctx.fillStyle = '#94ac7e';
  ctx.beginPath();
  ctx.moveTo(0, 389);
  ctx.bezierCurveTo(12, 376, 22, 380, 25, 390);
  ctx.bezierCurveTo(34, 365, 51, 377, 49, 390);
  ctx.lineTo(62, 392);
  ctx.lineTo(0, 397);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width, 388);
  ctx.bezierCurveTo(width - 15, 367, width - 31, 378, width - 30, 390);
  ctx.bezierCurveTo(width - 41, 373, width - 54, 385, width - 54, 393);
  ctx.lineTo(width, 398);
  ctx.fill();
}

// Spectators lean on a low board behind the court and bounce on big moments.
const FANS = ['#8fa47c', '#c9a27d', '#a9b98f', '#d3b48d', '#7f977a', '#c48f73'];
function drawCrowd(ctx: CanvasRenderingContext2D, width: number, time: number, energy: number, reducedMotion: boolean) {
  for (let i = 0, x = 20; x < width - 10; i++, x += 25 + ((i * 7) % 5) * 3) {
    const hop = reducedMotion ? 0 : Math.abs(Math.sin(time * (9 + (i % 4)) + i * 1.7)) * energy * 11 + Math.sin(time * 1.5 + i) * 0.8;
    const y = 369 - hop - (i % 3) * 2;
    const shirt = FANS[(i * 5 + 2) % FANS.length];
    if (energy > 0.45 && i % 2 === 0) {
      ctx.strokeStyle = shirt;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 9);
      ctx.lineTo(x - 10, y - 8);
      ctx.moveTo(x + 6, y + 9);
      ctx.lineTo(x + 10, y - 8);
      ctx.stroke();
    }
    rounded(ctx, x - 8, y + 6, 16, 24, 6, shirt);
    ellipse(ctx, x, y, 6.5, 6.5, i % 2 ? '#efd0ad' : '#dcb48f');
    ctx.fillStyle = FANS[(i * 3) % FANS.length];
    ctx.beginPath();
    ctx.arc(x, y - 1, 6.7, Math.PI, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#4f6f55';
  ctx.fillRect(0, 378, width, 11);
  ctx.fillStyle = '#dbe6ad';
  ctx.fillRect(0, 378, width, 1.8);
}

// Glass side walls, where the ball really bounces. Out of bounds is shaded.
function drawSideWalls(ctx: CanvasRenderingContext2D, width: number, margin: number) {
  const base = PHYSICS.floor + 6;
  for (const left of [true, false]) {
    const face = left ? PHYSICS.sideWall : width - PHYSICS.sideWall;
    const direction = left ? -1 : 1;
    const outer = face + direction * 7;
    if (margin > 8) {
      ctx.fillStyle = '#3c584526';
      ctx.fillRect(left ? -margin - 2 : outer, -600, margin + 2 - 2, 1300);
    }
    ctx.fillStyle = '#e9f3e6a6';
    ctx.fillRect(Math.min(face, outer), -600, 7, 600 + base);
    ctx.strokeStyle = '#7f9c83';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(face, -600);
    ctx.lineTo(face, base);
    ctx.stroke();
    ctx.fillStyle = '#55765c';
    for (const y of [60, 190, 320]) ctx.fillRect(Math.min(face, outer) - 1, y, 9, 5);
    rounded(ctx, Math.min(face, outer) - 3, base - 5, 13, 9, 2, '#486347');
  }
}

// Court-wide power effects that sit behind the players.
function drawPowerField(ctx: CanvasRenderingContext2D, engine: GameEngine, reducedMotion: boolean) {
  const time = engine.visualTime;
  const middle = engine.width / 2;
  if (engine.floating > 0) {
    const left = engine.floatSide === 0 ? PHYSICS.sideWall : middle;
    const span = middle - PHYSICS.sideWall;
    const fade = Math.min(1, engine.floating);
    const tint = ctx.createLinearGradient(0, 60, 0, PHYSICS.floor);
    tint.addColorStop(0, '#5666c400');
    tint.addColorStop(1, '#5666c455');
    ctx.globalAlpha = fade;
    ctx.fillStyle = tint;
    ctx.fillRect(left, 60, span, PHYSICS.floor - 56);
    ctx.fillStyle = '#eef0ff';
    for (let i = 0; i < 16; i++) {
      const rise = reducedMotion ? 0.5 : (time * (0.12 + (i % 4) * 0.04) + i * 0.137) % 1;
      ctx.globalAlpha = fade * (1 - rise) * 0.9;
      ctx.fillRect(left + ((i * 97.3) % span), PHYSICS.floor - rise * 320, 4, 4);
    }
    ctx.globalAlpha = 1;
  }
  for (const player of engine.players) {
    if (player.shield <= 0) continue;
    const left = player.side === 0 ? PHYSICS.sideWall : middle + 8;
    const span = middle - 8 - PHYSICS.sideWall;
    const pulse = reducedMotion ? 0.7 : 0.6 + Math.sin(time * 6) * 0.2;
    const blink = player.shield < 1.5 && !reducedMotion ? (Math.sin(time * 20) > 0 ? 1 : 0.3) : 1;
    ctx.globalAlpha = blink;
    const glow = ctx.createLinearGradient(0, PHYSICS.floor - 44, 0, PHYSICS.floor + 2);
    glow.addColorStop(0, '#4fd0c300');
    glow.addColorStop(1, '#3fbdb199');
    ctx.fillStyle = glow;
    ctx.fillRect(left, PHYSICS.floor - 44, span, 46);
    ctx.globalAlpha = blink * pulse;
    ctx.strokeStyle = '#d8fff9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(left, PHYSICS.floor - 1);
    ctx.lineTo(left + span, PHYSICS.floor - 1);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (engine.wave) {
    const direction = engine.wave.side === 0 ? 1 : -1;
    for (let i = 0; i < 7; i++) {
      const x = engine.wave.x - direction * i * 15;
      const height = (i === 0 ? 34 : 46 - i * 6) * (i % 2 ? 0.75 : 1);
      ctx.globalAlpha = 1 - i * 0.12;
      ctx.fillStyle = i % 2 ? '#bfe6f5' : '#7cc3e2';
      ctx.beginPath();
      ctx.moveTo(x - 9, PHYSICS.floor + 3);
      ctx.lineTo(x + direction * 7, PHYSICS.floor - height);
      ctx.lineTo(x + 9, PHYSICS.floor + 3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// Auras, ice and countdown rings drawn over each player.
function drawPowerAura(ctx: CanvasRenderingContext2D, engine: GameEngine, player: Player, reducedMotion: boolean) {
  const time = engine.visualTime;
  const radius = engine.headRadius(player);
  const power = engine.powerOf(player.side);
  const color = POWERS[power].color;
  if (player.armed > 0) {
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * TAU + (reducedMotion ? 0 : time * (power === 'curve' ? 4 : 0.6));
      const flicker = reducedMotion ? 1 : 0.75 + Math.sin(time * 17 + i * 2.1) * 0.35;
      const reach = radius + 5;
      ctx.save();
      ctx.translate(player.x + Math.cos(angle) * reach, player.y + Math.sin(angle) * reach);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = power === 'curve' ? (i % 2 ? '#b58ee0' : '#8656bd') : i % 2 ? '#f6b23c' : '#e2562c';
      ctx.beginPath();
      ctx.moveTo(-5, 4);
      ctx.quadraticCurveTo(-6, -5, 0, -14 * flicker);
      ctx.quadraticCurveTo(6, -5, 5, 4);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  if (player.frozen > 0) {
    ctx.save();
    ctx.translate(player.x, player.y + 8);
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = '#bfe8f7';
    ctx.strokeStyle = '#5fb0d3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [i, [x, y]] of [[-34, 42], [-42, 4], [-27, -38], [4, -47], [33, -32], [42, 8], [33, 42]].entries()) {
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.strokeStyle = '#ffffffcc';
    ctx.beginPath();
    ctx.moveTo(-24, -18);
    ctx.lineTo(-10, -32);
    ctx.moveTo(-28, 0);
    ctx.lineTo(-16, -12);
    ctx.stroke();
    ctx.restore();
  }
  if (player.stun > 0) {
    for (let i = 0; i < 3; i++) {
      const angle = time * 7 + i * 2.1;
      ellipse(ctx, player.x + Math.cos(angle) * 24, player.y - radius - 10 + Math.sin(angle) * 5, 4, 4, '#f3b63f');
    }
  }
  const [left, total] = player.armed > 0 ? [player.armed, POWER_RULES.armedTime]
    : player.giant > 0 ? [player.giant, POWER_RULES.giantTime]
      : player.shield > 0 ? [player.shield, POWER_RULES.shieldTime]
        : player.frozen > 0 ? [player.frozen, POWER_RULES.frozenTime]
          : engine.floating > 0 && engine.floatSide === player.side ? [engine.floating, POWER_RULES.gravityTime] : [0, 1];
  if (left > 0) {
    rounded(ctx, player.x - 26, PHYSICS.floor + 22, 52, 6, 3, '#fbf8e8');
    rounded(ctx, player.x - 25, PHYSICS.floor + 23, 50 * Math.min(1, left / total), 4, 2, player.frozen > 0 ? '#3f97c4' : color);
  }
}

function drawEffects(ctx: CanvasRenderingContext2D, engine: GameEngine, reducedMotion: boolean) {
  if (!reducedMotion) for (const ring of engine.rings) {
    const progress = 1 - ring.life / ring.maxLife;
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 5 * (1 - progress) + 1;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, 12 + ring.size * (1 - (1 - progress) ** 3), 0, TAU);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (const popup of engine.popups) {
    const pop = reducedMotion ? 1 : 1 + Math.max(0, popup.life - 0.78) * 4;
    ctx.save();
    ctx.globalAlpha = Math.min(1, popup.life * 3);
    ctx.translate(popup.x, popup.y);
    ctx.scale(pop, pop);
    ctx.font = `600 ${popup.big ? 25 : 15}px "Outfit", sans-serif`;
    ctx.lineWidth = popup.big ? 6 : 4;
    ctx.strokeStyle = '#fbf8e8';
    ctx.strokeText(popup.text, 0, 0);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// The marker and pointer used by the tutorial.
function drawLesson(ctx: CanvasRenderingContext2D, engine: GameEngine, reducedMotion: boolean) {
  const practice = engine.practice;
  if (!practice || practice.done > 0) return;
  const pulse = reducedMotion ? 0.5 : 0.5 + Math.sin(engine.visualTime * 5) * 0.5;
  ctx.strokeStyle = '#fff6d6';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.ellipse(practice.spawnX, PHYSICS.floor + 3, 34 + pulse * 5, 8 + pulse, 0, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(practice.spawnX, engine.ball.y + 24);
  ctx.lineTo(practice.spawnX, PHYSICS.floor - 12);
  ctx.globalAlpha = 0.45;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
}

// Touches used this turn, drawn above the player so eyes stay on the rally.
function drawTouches(ctx: CanvasRenderingContext2D, engine: GameEngine) {
  if (engine.touchSide === null || engine.touches === 0 || engine.phase !== 'playing') return;
  const player = engine.players[engine.touchSide];
  const last = engine.touches >= PHYSICS.maxTouches;
  const top = player.y - engine.headRadius(player) - 17;
  for (let i = 0; i < PHYSICS.maxTouches; i++) {
    const x = player.x + (i - 1) * 13;
    const used = i < engine.touches;
    ellipse(ctx, x, top, 5.2, 5.2, '#fbf8e8');
    ellipse(ctx, x, top, 3.6, 3.6, used ? (last ? '#c4502f' : '#55765c') : '#cfd6bd');
  }
}

function drawWall(ctx: CanvasRenderingContext2D, width: number) {
  const x = width / 2;
  const top = PHYSICS.wallTop;
  ctx.fillStyle = '#876f5022';
  ctx.beginPath();
  ctx.moveTo(x - 7, PHYSICS.floor + 2);
  ctx.lineTo(x + 9, PHYSICS.floor + 2);
  ctx.lineTo(x + 49, PHYSICS.floor + 17);
  ctx.lineTo(x + 30, PHYSICS.floor + 17);
  ctx.fill();
  rounded(ctx, x - 8, top, 16, PHYSICS.floor - top + 1, 3, '#5d7b5c');
  ctx.fillStyle = '#456749';
  ctx.fillRect(x + 3, top + 3, 5, PHYSICS.floor - top - 2);
  ctx.strokeStyle = '#a6bb8e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = top + 12; y < PHYSICS.floor - 5; y += 11) {
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x + 3, y);
  }
  ctx.moveTo(x - 2, top + 4);
  ctx.lineTo(x - 2, PHYSICS.floor - 2);
  ctx.stroke();
  rounded(ctx, x - 11, top - 3, 22, 7, 3, '#e7e4be');
  rounded(ctx, x - 13, PHYSICS.floor - 3, 26, 6, 2, '#486347');
}

function drawPlayer(ctx: CanvasRenderingContext2D, player: Player, ball: { x: number; y: number }, time: number, idle: boolean, reducedMotion: boolean, local: boolean, online = false, onlineSide: 0 | 1 = 0, onlineNames: [string, string] = ['Player 1', 'Player 2']) {
  const isHuman = player.side === 0;
  const main = isHuman ? '#527c59' : '#da8965';
  const dark = isHuman ? '#31533d' : '#a46549';
  const skin = isHuman ? '#e1e5b2' : '#f1c29b';
  const jumpHeight = PHYSICS.standingY - player.y;
  ellipse(ctx, player.x + 4, PHYSICS.floor + 3, 30 - jumpHeight * 0.09, 6, '#6f5e4130');

  if (player.dash > 0 && !reducedMotion) {
    for (let i = 3; i >= 1; i--) {
      ctx.globalAlpha = 0.16 - i * 0.035;
      ellipse(ctx, player.x - player.dashDirection * i * 22, player.y, 29, 29, main);
      ellipse(ctx, player.x - player.dashDirection * i * 22, player.y + 28, 18, 16, main);
    }
    ctx.globalAlpha = 1;
  }
  if (player.dashCooldown > 0) {
    rounded(ctx, player.x - 18, PHYSICS.floor + 14, 36, 4, 2, '#8a6a4a40');
    rounded(ctx, player.x - 18, PHYSICS.floor + 14, 36 * (1 - player.dashCooldown / PHYSICS.dashCooldown), 4, 2, dark);
  }

  ctx.save();
  const breathing = idle && !reducedMotion ? Math.sin(time * 2.2 + player.side * 2) * 1.4 : 0;
  ctx.translate(player.x, player.y + breathing);
  const lean = player.dash > 0 ? player.dashDirection * 0.38 : player.vx * 0.0002;
  ctx.rotate(lean);
  const gait = player.grounded && Math.abs(player.vx) > 30 ? Math.sin(time * 19) * 4 : 0;

  if (player.smash > 0 || player.set > 0) {
    ctx.strokeStyle = player.smash > 0 ? '#f0b45c' : '#f7edcb';
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, 35, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Arms lift in the air and for a set.
  const reach = player.set > 0 ? 24 : player.grounded ? 0 : 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-13, 24);
  ctx.lineTo(-24 - reach * 0.45, 34 - gait - reach);
  ctx.moveTo(13, 24);
  ctx.lineTo(24 + reach * 0.45, 32 + gait - reach);
  ctx.stroke();
  ellipse(ctx, -25 - reach * 0.45, 34 - gait - reach, 4.5, 4.5, skin);
  ellipse(ctx, 25 + reach * 0.45, 32 + gait - reach, 4.5, 4.5, skin);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-9, 34);
  ctx.lineTo(-12 - gait, 46);
  ctx.moveTo(9, 34);
  ctx.lineTo(12 + gait, 46);
  ctx.stroke();
  rounded(ctx, -21 - gait, 43, 18, 8, 4, '#f5edce');
  rounded(ctx, 4 + gait, 43, 18, 8, 4, '#f5edce');
  rounded(ctx, -19, 14, 38, 28, 12, main);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-13, 35);
  ctx.quadraticCurveTo(0, 39, 13, 35);
  ctx.stroke();

  ctx.save();
  const squash = player.squash * 0.12;
  // Grow and shrink smoothly at the ends of Giant Head.
  const size = player.giant > 0 ? 1 + (POWER_RULES.giantScale - 1) * Math.min(1, player.giant * 3, (POWER_RULES.giantTime - player.giant) * 5 + 0.2) : 1;
  ctx.scale((1 + squash) * size, (1 - squash) * size);
  ctx.fillStyle = COLORS.cream;
  ctx.beginPath();
  ctx.moveTo(24, -15);
  ctx.lineTo(40, -10);
  ctx.lineTo(31, -5);
  ctx.lineTo(27, 2);
  ctx.closePath();
  ctx.fill();

  ellipse(ctx, 0, 0, 29, 29, main);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 29, 0, TAU);
  ctx.stroke();
  ellipse(ctx, 0, 7, 21, 18, skin);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 28.5, 0, TAU);
  ctx.clip();
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(-30, -18, 60, 9);
  ctx.fillStyle = '#dfcfa1';
  ctx.fillRect(-30, -12, 60, 1.6);
  ctx.restore();

  const blinking = idle && (time + player.side * 2) % 5.8 < 0.13;
  ctx.fillStyle = dark;
  if (blinking) {
    rounded(ctx, -11, 3, 6, 2, 1, dark);
    rounded(ctx, 5, 3, 6, 2, 1, dark);
  } else {
    // Eyes follow the ball.
    const gaze = Math.atan2(ball.y - player.y, ball.x - player.x);
    const lookX = Math.cos(gaze) * 2.2;
    const lookY = Math.sin(gaze) * 1.6;
    ellipse(ctx, -8, 3, 4.6, 5, '#fffaf0');
    ellipse(ctx, 8, 3, 4.6, 5, '#fffaf0');
    ellipse(ctx, -8 + lookX, 3 + lookY, 2.5, 3, dark);
    ellipse(ctx, 8 + lookX, 3 + lookY, 2.5, 3, dark);
    ellipse(ctx, -7.4 + lookX, 2 + lookY, 0.8, 0.8, '#fff6de');
    ellipse(ctx, 8.6 + lookX, 2 + lookY, 0.8, 0.8, '#fff6de');
  }
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  const focus = player.smash > 0 || player.dash > 0 ? 2 : 0;
  ctx.moveTo(-12, -5 - focus);
  ctx.lineTo(-5, -4 + focus);
  ctx.moveTo(5, -4 + focus);
  ctx.lineTo(12, -5 - focus);
  if (player.grounded && player.dash <= 0) {
    ctx.moveTo(-5, 14);
    ctx.quadraticCurveTo(1, 19, 7, 13);
  }
  ctx.stroke();
  if (!player.grounded || player.dash > 0) ellipse(ctx, 0, 15, 4.6, 3.8, dark);
  ellipse(ctx, -14, 12, 3.5, 1.8, isHuman ? '#bfc791' : '#e7a27d');
  ellipse(ctx, 14, 12, 3.5, 1.8, isHuman ? '#bfc791' : '#e7a27d');
  ctx.restore();
  ctx.restore();

  ctx.font = '600 10px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7e664d';
  const onlineLabel = player.side === onlineSide ? 'Y O U' : onlineNames[player.side].trim().toUpperCase().slice(0, 16);
  ctx.fillText(local ? `P L A Y E R  ${player.side + 1}` : online ? onlineLabel : isHuman ? 'Y O U' : 'T H E  B O T', player.x, 481);
}

function drawBall(ctx: CanvasRenderingContext2D, engine: GameEngine, reducedMotion: boolean) {
  const ball = engine.ball;
  const idle = engine.phase === 'ready';
  const x = ball.x;
  const y = ball.y + (idle && !reducedMotion ? Math.sin(engine.visualTime * 1.6) * 8 : 0);
  const r = PHYSICS.ballRadius;
  const height = Math.max(0, PHYSICS.floor - y);
  ellipse(ctx, x + 4, PHYSICS.floor + 1, Math.max(6, 18 - height * 0.025), 3.5, '#6f5e4120');
  if (!idle && engine.phase !== 'point') {
    const fast = Math.hypot(ball.vx, ball.vy) > 660 || !!ball.mark || !!ball.curve;
    const trail = ball.mark === 'fire' ? '#e8552b' : ball.curve ? '#9a66d6' : fast ? '#efa650' : '#e8d9a3';
    for (let i = engine.trail.length - 1; i >= 1; i--) {
      const position = engine.trail[i];
      const opacity = (1 - i / engine.trail.length) * (fast ? 0.42 : 0.13);
      ctx.globalAlpha = opacity;
      ellipse(ctx, position.x, position.y, r * (1 - i * 0.055), r * (1 - i * 0.055), trail);
    }
    ctx.globalAlpha = 1;
  }

  if (ball.mark === 'fire' || ball.curve) {
    const glow = ctx.createRadialGradient(x, y, 6, x, y, 34);
    glow.addColorStop(0, ball.curve ? '#a978e6cc' : '#ffb03acc');
    glow.addColorStop(1, ball.curve ? '#8656bd00' : '#e2462000');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 34, y - 34, 68, 68);
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ball.angle + (idle && !reducedMotion ? engine.visualTime * 0.15 : 0));
  ellipse(ctx, 0, 0, r, r, '#fbefc9');
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.clip();
  for (let i = 0; i < 3; i++) {
    ctx.rotate(TAU / 3);
    ctx.fillStyle = i === 1 ? '#deba70' : '#69856a';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(8, -4, 13, -8, 11, -16);
    ctx.lineTo(22, -10);
    ctx.lineTo(20, 4);
    ctx.bezierCurveTo(11, -2, 6, -4, 0, 0);
    ctx.fill();
    ctx.strokeStyle = '#62765a';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(7, 8, 3, 15, 0, 19);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#45634c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

interface BackgroundCache {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr: number;
  scale: number;
}

const backgrounds = new WeakMap<GameEngine, BackgroundCache>();

function getBackground(engine: GameEngine, width: number, height: number, dpr: number, scale: number, offsetY: number) {
  const existing = backgrounds.get(engine);
  if (existing && existing.width === width && existing.height === height && existing.dpr === dpr && existing.scale === scale) return existing.canvas;
  // The detailed court is painted once per resize or court change, not sixty times a second.
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const context = canvas.getContext('2d', { alpha: false })!;
  context.fillStyle = COLORS.sky;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.setTransform(dpr * scale, 0, 0, dpr * scale, 0, offsetY * dpr);
  drawLandscape(context, width / scale);
  backgrounds.set(engine, { canvas, width, height, dpr, scale });
  return canvas;
}

export function renderGame(ctx: CanvasRenderingContext2D, engine: GameEngine, width: number, height: number, dpr: number, reducedMotion: boolean) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Fit the complete physics space, including high lobs, in every orientation.
  const scale = Math.min(width / engine.width, height / PHYSICS.height);
  const offsetX = (width - engine.width * scale) / 2;
  const offsetY = height - PHYSICS.height * scale;
  const background = getBackground(engine, width, height, dpr, scale, offsetY);
  ctx.drawImage(background, 0, 0, width, height);
  ctx.save();
  if (engine.shake > 0 && !reducedMotion) {
    ctx.translate(Math.sin(engine.visualTime * 160) * engine.shake * scale, Math.cos(engine.visualTime * 137) * engine.shake * scale * 0.6);
    ctx.drawImage(background, 0, 0, width, height);
  }
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.translate(-offsetX / scale, 0);
  drawSkyMotion(ctx, width / scale, engine.visualTime, reducedMotion);
  drawCrowd(ctx, width / scale, engine.visualTime, engine.crowd, reducedMotion);
  ctx.restore();
  drawSideWalls(ctx, engine.width, offsetX / scale);
  drawWall(ctx, engine.width);
  drawPowerField(ctx, engine, reducedMotion);
  drawLesson(ctx, engine, reducedMotion);
  const idle = engine.phase === 'ready' || engine.phase === 'over';
  for (const player of engine.players) drawPlayer(ctx, player, engine.ball, engine.visualTime, idle, reducedMotion, engine.mode === 'local', engine.mode === 'online', engine.onlineSide, engine.playerNames);
  for (const player of engine.players) drawPowerAura(ctx, engine, player, reducedMotion);
  drawBall(ctx, engine, reducedMotion);
  drawTouches(ctx, engine);

  if (engine.phase === 'paused' || engine.phase === 'over') {
    ctx.fillStyle = '#f1f3e8e8';
    ctx.fillRect(-offsetX / scale, -offsetY / scale, width / scale, height / scale);
  }

  // Darken the edges while match point hangs in the air.
  if (engine.timeScale < 0.75 && !engine.practice) {
    const shade = ctx.createRadialGradient(engine.ball.x, engine.ball.y, 90, engine.ball.x, engine.ball.y, 620);
    shade.addColorStop(0, '#2b443300');
    shade.addColorStop(1, '#2b443377');
    ctx.fillStyle = shade;
    ctx.fillRect(-offsetX / scale, -offsetY / scale, width / scale, height / scale);
  }

  if (engine.phase !== 'paused' && engine.phase !== 'over') drawEffects(ctx, engine, reducedMotion);
  for (const p of engine.particles) {
    if (reducedMotion && p.confetti) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.4));
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    if (p.confetti) ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    else {
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.4, 0);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.4, 0);
      ctx.fill();
    }
    ctx.restore();
  }
  if (engine.feedbackLife > 0 && engine.phase === 'playing') {
    ctx.globalAlpha = Math.min(1, engine.feedbackLife * 2);
    ctx.font = '600 12px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#607253';
    ctx.fillText(engine.feedback, engine.width / 2, 160 - (1 - Math.min(1, engine.feedbackLife)) * 10);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}