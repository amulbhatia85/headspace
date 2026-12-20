import { GameEngine, PHYSICS, type Player } from './engine';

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

function drawPlayer(ctx: CanvasRenderingContext2D, player: Player, time: number, idle: boolean, reducedMotion: boolean, local: boolean, online = false, onlineSide: 0 | 1 = 0, onlineNames: [string, string] = ['Player 1', 'Player 2']) {
  const isHuman = player.side === 0;
  const main = isHuman ? '#527c59' : '#da8965';
  const dark = isHuman ? '#31533d' : '#a46549';
  const skin = isHuman ? '#e1e5b2' : '#f1c29b';
  const jumpHeight = PHYSICS.standingY - player.y;
  ellipse(ctx, player.x + 4, PHYSICS.floor + 3, 30 - jumpHeight * 0.09, 6, '#6f5e4130');

  ctx.save();
  const breathing = idle && !reducedMotion ? Math.sin(time * 2.2 + player.side * 2) * 1.4 : 0;
  ctx.translate(player.x, player.y + breathing);
  const lean = player.vx * 0.0002;
  ctx.rotate(lean);
  const gait = player.grounded && Math.abs(player.vx) > 30 ? Math.sin(time * 19) * 4 : 0;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-13, 24);
  ctx.lineTo(-24, 34 - gait);
  ctx.moveTo(13, 24);
  ctx.lineTo(24, 32 + gait);
  ctx.stroke();
  ellipse(ctx, -25, 34 - gait, 4.5, 4.5, skin);
  ellipse(ctx, 25, 32 + gait, 4.5, 4.5, skin);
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
  ctx.scale(1 + squash, 1 - squash);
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
    ellipse(ctx, -8, 3, 2.5, 3.1, dark);
    ellipse(ctx, 8, 3, 2.5, 3.1, dark);
    ellipse(ctx, -7.3, 2.1, 0.8, 0.8, '#fff6de');
    ellipse(ctx, 8.7, 2.1, 0.8, 0.8, '#fff6de');
  }
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-11, -4);
  ctx.lineTo(-5, -3);
  ctx.moveTo(5, -3);
  ctx.lineTo(11, -4);
  ctx.moveTo(-5, 14);
  ctx.quadraticCurveTo(1, 19, 7, 13);
  ctx.stroke();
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
    for (let i = engine.trail.length - 1; i >= 1; i--) {
      const position = engine.trail[i];
      const opacity = (1 - i / engine.trail.length) * 0.13;
      ctx.globalAlpha = opacity;
      ellipse(ctx, position.x, position.y, r * (1 - i * 0.055), r * (1 - i * 0.055), '#e8d9a3');
    }
    ctx.globalAlpha = 1;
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
  ctx.restore();
  drawWall(ctx, engine.width);
  const idle = engine.phase === 'ready' || engine.phase === 'over';
  for (const player of engine.players) drawPlayer(ctx, player, engine.visualTime, idle, reducedMotion, engine.mode === 'local', engine.mode === 'online', engine.onlineSide, engine.playerNames);
  drawBall(ctx, engine, reducedMotion);

  if (engine.phase === 'paused' || engine.phase === 'over') {
    ctx.fillStyle = '#f1f3e8e8';
    ctx.fillRect(-offsetX / scale, -offsetY / scale, width / scale, height / scale);
  }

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