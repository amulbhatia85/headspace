import { GameEngine, PHYSICS, type Player } from './engine';
import { CHARACTERS, drawHead, type Mood } from './characters';
import { COURTS, type CourtId, type CourtInfo } from './courts';
import { POWER_RULES, POWERS } from './powers';
import { drawBackdropMotion, drawWeather, paintCourt } from './scenery';

const TAU = Math.PI * 2;

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function oval(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient, rotation = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.05, rx), Math.max(0.05, ry), rotation, 0, TAU);
  ctx.fill();
}

function line(ctx: CanvasRenderingContext2D, color: string, width: number, points: number[][]) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach(([x, y], index) => { if (index) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.stroke();
}

function lin(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) gradient.addColorStop(Math.max(0, Math.min(1, offset)), color);
  return gradient;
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
  const sky = ctx.createLinearGradient(0, -200, 0, 330);
  sky.addColorStop(0, '#d3e6e4');
  sky.addColorStop(0.6, '#eef1e2');
  sky.addColorStop(1, '#fbf3da');
  ctx.fillStyle = sky;
  ctx.fillRect(0, -700, width, 1300);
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
function drawCrowd(ctx: CanvasRenderingContext2D, court: CourtInfo, width: number, time: number, energy: number, reducedMotion: boolean) {
  const FANS = court.fans;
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
    ellipse(ctx, x, y, 6.5, 6.5, court.skins[(i * 7) % court.skins.length]);
    ctx.fillStyle = FANS[(i * 3) % FANS.length];
    ctx.beginPath();
    ctx.arc(x, y - 1, 6.7, Math.PI, TAU);
    ctx.fill();
  }
  ctx.fillStyle = court.board;
  ctx.fillRect(0, 378, width, 11);
  ctx.fillStyle = court.boardEdge;
  ctx.fillRect(0, 378, width, 1.8);
}

// Side netting, where the ball really bounces. Out of bounds is shaded.
function drawSideNets(ctx: CanvasRenderingContext2D, court: CourtInfo, width: number, margin: number) {
  const base = PHYSICS.floor + 6;
  const panelTop = 44;
  for (const left of [true, false]) {
    const face = left ? PHYSICS.sideNet : width - PHYSICS.sideNet;
    const direction = left ? -1 : 1;
    const outer = face + direction * 15;
    const x0 = Math.min(face, outer);
    const panelWidth = Math.abs(outer - face);
    if (margin > 8) {
      ctx.fillStyle = court.bounds;
      ctx.fillRect(left ? -margin - 2 : outer, -600, margin, 1300);
    }
    // The taut mesh panel.
    ctx.fillStyle = court.sideNet;
    ctx.fillRect(x0, panelTop, panelWidth, base - panelTop);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, panelTop, panelWidth, base - panelTop);
    ctx.clip();
    ctx.strokeStyle = `${court.sideNetEdge}cc`;
    ctx.lineWidth = 1;
    for (let y = panelTop; y < base; y += 7) {
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + panelWidth, y); ctx.stroke();
    }
    for (let y = panelTop - 10; y < base + 10; y += 10) {
      ctx.beginPath();
      ctx.moveTo(x0, y); ctx.lineTo(x0 + panelWidth, y + 10);
      ctx.moveTo(x0 + panelWidth, y); ctx.lineTo(x0, y + 10);
      ctx.stroke();
    }
    ctx.restore();
    // Face rope, fading above the court.
    ctx.strokeStyle = court.sideNetEdge;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(face, panelTop - 4); ctx.lineTo(face, base); ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(face, -600); ctx.lineTo(face, panelTop); ctx.stroke();
    ctx.globalAlpha = 1;
    // Net ties and the floor clamp.
    for (const y of [96, 216, 336]) {
      rounded(ctx, x0 - 1, y, panelWidth + 2, 4, 2, court.netShade);
      ellipse(ctx, face, y + 2, 1.7, 1.7, court.netTape);
    }
    rounded(ctx, x0 - 2, base - 6, panelWidth + 4, 9, 2.5, court.netShade);
    ellipse(ctx, face, base - 2.5, 2.4, 1.6, court.netTape);
  }
}

// Court-wide power effects that sit behind the players.
function drawPowerField(ctx: CanvasRenderingContext2D, engine: GameEngine, reducedMotion: boolean) {
  const time = engine.visualTime;
  const middle = engine.width / 2;
  if (engine.floating > 0) {
    const left = engine.floatSide === 0 ? PHYSICS.sideNet : middle;
    const span = middle - PHYSICS.sideNet;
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
    const left = player.side === 0 ? PHYSICS.sideNet : middle + 8;
    const span = middle - 8 - PHYSICS.sideNet;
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

// The centre net: taped top, taut mesh and floor anchors. Physics is a
// solid slab in the same footprint, so the ball bounces off the mesh.
function drawNet(ctx: CanvasRenderingContext2D, court: CourtInfo, width: number) {
  const x = width / 2;
  const top = PHYSICS.netTop;
  const bottom = PHYSICS.floor + 2;
  const half = 15;
  ellipse(ctx, x + 6, PHYSICS.floor + 5, 50, 6, court.shadow);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - half, top, half * 2, bottom - top);
  ctx.clip();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = court.netShade;
  ctx.fillRect(x - half, top, half * 2, bottom - top);
  ctx.globalAlpha = 1;
  // A diamond lattice, drawn twice: a shadow pass, then the lit strands.
  const lattice = (offset: number, color: string, width: number, alpha: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (let y = top - 26; y < bottom + 26; y += 10) {
      ctx.moveTo(x - half + offset, y);
      ctx.lineTo(x + half + offset, y + 10);
      ctx.moveTo(x + half + offset, y);
      ctx.lineTo(x - half + offset, y + 10);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  lattice(1, court.netShade, 2.4, 0.45);
  lattice(0, court.netMesh, 1.1, 0.95);
  ctx.restore();
  // Edge ropes only: inner ropes would make the mesh read as a ladder.
  ctx.strokeStyle = court.netRope;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x - half, top); ctx.lineTo(x - half, bottom);
  ctx.moveTo(x + half, top); ctx.lineTo(x + half, bottom);
  ctx.stroke();
  ctx.fillStyle = court.netRope;
  for (let y = top + 9; y < bottom - 6; y += 12) {
    for (const edge of [x - half, x + half]) {
      ctx.beginPath(); ctx.arc(edge, y, 1.3, 0, TAU); ctx.fill();
    }
  }
  // White tape across the top, stitched down.
  rounded(ctx, x - 18, top - 5, 36, 9, 3.5, court.netTape);
  ctx.strokeStyle = `${court.netShade}66`;
  ctx.lineWidth = 0.8;
  for (let stitch = x - 14; stitch <= x + 14; stitch += 4) {
    ctx.beginPath(); ctx.moveTo(stitch, top - 3.5); ctx.lineTo(stitch, top + 3.5); ctx.stroke();
  }
  // Bottom tape and the two floor anchors.
  rounded(ctx, x - 15, bottom - 6, 30, 6, 2.5, court.netShade);
  rounded(ctx, x - 26, bottom - 4, 10, 6, 2, court.netRope);
  rounded(ctx, x + 16, bottom - 4, 10, 6, 2, court.netRope);
  ellipse(ctx, x - 21, bottom - 1, 2.4, 1.5, court.netTape);
  ellipse(ctx, x + 21, bottom - 1, 2.4, 1.5, court.netTape);
}

function moodOf(engine: GameEngine, player: Player): Mood {
  const decided = engine.phase === 'over' ? engine.winner : engine.phase === 'point' ? engine.pointWinner : null;
  if (decided !== null) return decided === player.side ? 'happy' : 'sad';
  if (engine.practice && engine.practice.done > 0 && player.side === 0) return 'happy';
  if (player.stun > 0 || player.frozen > 0) return 'shock';
  if (player.smash > 0 || player.dash > 0 || player.armed > 0) return 'focus';
  return player.grounded ? 'calm' : 'air';
}

function drawPlayer(ctx: CanvasRenderingContext2D, engine: GameEngine, player: Player, reducedMotion: boolean, mirrored = false) {
  const { ball, visualTime: time } = engine;
  const idle = engine.phase === 'ready' || engine.phase === 'over';
  const court = COURTS[engine.court];
  const id = engine.characters[player.side];
  const look = CHARACTERS[id];
  // Jerseys keep the side colors, so any two characters stay easy to tell apart.
  const main = player.side === 0 ? '#4f8a5c' : '#dd7f57';
  const dark = player.side === 0 ? '#2c5239' : '#98502f';
  const hand = id === 'bolt' ? look.main : id === 'tara' ? look.main : look.skin;
  const mood = moodOf(engine, player);
  const jumpHeight = PHYSICS.standingY - player.y;
  if (!mirrored) ellipse(ctx, player.x + 4, PHYSICS.floor + 3, Math.max(14, 31 - jumpHeight * 0.09), 6, court.shadow);

  if (player.dash > 0 && !reducedMotion) {
    for (let i = 3; i >= 1; i--) {
      ctx.globalAlpha = (0.2 - i * 0.04) * (mirrored ? 0.3 : 1);
      ellipse(ctx, player.x - player.dashDirection * i * 22, player.y, 29, 29, look.main);
      ellipse(ctx, player.x - player.dashDirection * i * 22, player.y + 28, 18, 16, main);
    }
    ctx.globalAlpha = mirrored ? 0.2 : 1;
  }
  if (player.dashCooldown > 0 && !mirrored) {
    rounded(ctx, player.x - 18, PHYSICS.floor + 14, 36, 4, 2, '#1c2b3a40');
    rounded(ctx, player.x - 18, PHYSICS.floor + 14, 36 * (1 - player.dashCooldown / PHYSICS.dashCooldown), 4, 2, main);
  }

  ctx.save();
  const breathing = idle && !reducedMotion ? Math.sin(time * 2.2 + player.side * 2) * 1.4 : 0;
  const cheering = mood === 'happy' && player.grounded && !reducedMotion;
  const hop = cheering ? Math.abs(Math.sin(time * 7)) * 17 : 0;
  ctx.translate(player.x, player.y + breathing - hop);
  const lean = player.grounded ? Math.max(-0.14, Math.min(0.14, player.vx / 950)) : 0;
  ctx.rotate(player.dash > 0 ? player.dashDirection * 0.38 : mood === 'sad' ? (player.side === 0 ? -0.07 : 0.07) : lean);
  const running = player.grounded && Math.abs(player.vx) > 30;
  const gait = running ? Math.sin(time * 19) * 4 : 0;

  if (player.smash > 0 || player.set > 0) {
    ctx.strokeStyle = player.smash > 0 ? '#f0b45c' : '#f7edcb';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 36, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  // Arms lift in the air, for a set, and to celebrate.
  const reach = mood === 'happy' ? 33 : player.set > 0 ? 24 : player.grounded ? 0 : 14;
  const wave = cheering ? Math.sin(time * 14) * 4 : 0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const hands: [number, number][] = [
    [-31 - reach * 0.5 + wave * 0.4, 38 - gait * 0.7 - reach + wave],
    [31 + reach * 0.5 - wave * 0.4, 37 + gait * 0.7 - reach - wave],
  ];
  const elbows: [number, number][] = [
    [-31 - gait * 0.4, 31 - reach * 0.35],
    [31 - gait * 0.4, 30 - reach * 0.35],
  ];

  // Legs: shorts, socks and sneakers.
  const tuck = player.grounded ? 0 : 5;
  const knees: [number, number][] = [[-11 - gait * 0.9, 45 - tuck * 0.6], [11 + gait * 0.9, 45 - tuck * 0.6]];
  const ankles: [number, number][] = [[-13 - gait, 52 - tuck - Math.max(0, gait)], [13 + gait, 52 - tuck * 0.5 - Math.max(0, -gait)]];
  for (const [shorts, sock] of [[0, 1], [1, 0]] as [number, number][]) {
    const side = shorts === 0 ? -0.7 : 0.7;
    ctx.strokeStyle = look.dark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(knees[0 + sock][0] + side * 3, 41);
    ctx.lineTo(knees[0 + sock][0], knees[0 + sock][1]);
    ctx.stroke();
    ctx.strokeStyle = '#f4efe0';
    ctx.lineWidth = 6.4;
    ctx.beginPath();
    ctx.moveTo(knees[0 + sock][0], knees[0 + sock][1]);
    ctx.lineTo(ankles[0 + sock][0] * 0.92, ankles[0 + sock][1] - 2);
    ctx.stroke();
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(knees[0 + sock][0], knees[0 + sock][1] + 2);
    ctx.lineTo(knees[0 + sock][0], knees[0 + sock][1] + 5);
    ctx.stroke();
  }
  for (const [index, [x, y]] of ankles.entries()) {
    const dir = index === 0 ? -1 : 1;
    rounded(ctx, x + dir * 1.5 - 11, y - 3.6, 22, 9.2, 4.4, '#fbf7ea');
    rounded(ctx, x + dir * 1.5 - 11, y + 2.2, 22, 3.6, 1.8, main);
    rounded(ctx, x + dir * 1.5 - 7, y + 3, 8, 2, 1, look.accent);
    rounded(ctx, x + dir * 1.5 - 9.5, y - 2.4, 7, 3.4, 1.7, '#ffffff8c');
  }
  // Shorts.
  const shorts = () => {
    ctx.beginPath();
    ctx.moveTo(-19, 35);
    ctx.quadraticCurveTo(0, 40, 19, 35);
    ctx.lineTo(17, 47);
    ctx.quadraticCurveTo(0, 50, -17, 47);
    ctx.closePath();
  };
  shorts();
  ctx.fillStyle = dark;
  ctx.fill();
  line(ctx, '#ffffff40', 1.4, [[-17, 46], [0, 48], [17, 46]]);

  // Torso: a tapered jersey with shoulder pads and side stripes.
  const torso = () => {
    ctx.beginPath();
    ctx.moveTo(-26, 21);
    ctx.quadraticCurveTo(-27, 30, -20, 38);
    ctx.quadraticCurveTo(-18, 42, -14, 43);
    ctx.quadraticCurveTo(0, 46, 14, 43);
    ctx.quadraticCurveTo(18, 42, 20, 38);
    ctx.quadraticCurveTo(27, 30, 26, 21);
    ctx.quadraticCurveTo(0, 27, -26, 21);
    ctx.closePath();
  };
  torso();
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.save();
  torso();
  ctx.clip();
  ctx.fillStyle = lin(ctx, -18, 22, 15, 44, [[0, main], [0.55, main], [1, dark]]);
  ctx.fillRect(-24, 18, 48, 28);
  // Shoulder light and chest shadow.
  ctx.fillStyle = lin(ctx, 0, 20, 0, 30, [[0, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']]);
  ctx.fillRect(-24, 18, 48, 14);
  ctx.fillStyle = lin(ctx, 0, 34, 0, 45, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.22)']]);
  ctx.fillRect(-24, 32, 48, 16);
  // Team side stripes.
  ctx.fillStyle = '#f8f4e8d0';
  ctx.beginPath(); ctx.moveTo(-24, 22); ctx.lineTo(-21, 22.4); ctx.lineTo(-13, 42); ctx.lineTo(-15.6, 42.4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(24, 22); ctx.lineTo(21, 22.4); ctx.lineTo(13, 42); ctx.lineTo(15.6, 42.4); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Shoulder pads.
  for (const side of [-1, 1]) {
    oval(ctx, side * 24.5, 25.8, 10, 8.4, dark);
    oval(ctx, side * 24.5, 24.8, 8.4, 6.8, main);
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    ctx.beginPath(); ctx.ellipse(side * 24.5, 22.6, 6.4, 2.8, side * -0.24, 0, TAU); ctx.fill();
  }
  // Chest badge and number, ringed in the character's accent.
  oval(ctx, 0, 31.4, 6.8, 5.8, look.accent);
  oval(ctx, 0, 31.4, 5.9, 4.9, '#fbf7ea');
  oval(ctx, 0, 31.4, 4.9, 3.9, dark);
  ctx.fillStyle = '#fbf7ea';
  ctx.font = '700 6px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(player.side + 1), 0, 33.6);
  // Arms: upper arm, forearm, glove.
  for (const side of [0, 1]) {
    const shoulder: [number, number] = [side === 0 ? -24 : 24, 26];
    const elbow = elbows[side];
    const handPoint = hands[side];
    ctx.strokeStyle = dark;
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(shoulder[0], shoulder[1]);
    ctx.lineTo(elbow[0], elbow[1]);
    ctx.stroke();
    ctx.strokeStyle = main;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(shoulder[0], shoulder[1]);
    ctx.lineTo(elbow[0], elbow[1]);
    ctx.stroke();
    ctx.strokeStyle = look.skin;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(elbow[0], elbow[1]);
    ctx.lineTo(handPoint[0], handPoint[1]);
    ctx.stroke();
    // Glove with an accent cuff and knuckle pad.
    oval(ctx, handPoint[0], handPoint[1], 5.6, 5.2, dark);
    oval(ctx, handPoint[0], handPoint[1] - 0.4, 4.4, 4, hand);
    line(ctx, '#ffffff55', 0.9, [[handPoint[0] - 2.6, handPoint[1] - 1.8], [handPoint[0] + 1.4, handPoint[1] - 2.6]]);
    line(ctx, look.accent, 1.4, [[handPoint[0] - 2.4, handPoint[1] + 2.6], [handPoint[0] + 2.4, handPoint[1] + 2.6]]);
    oval(ctx, handPoint[0] + (side === 0 ? 3.4 : -3.4), handPoint[1] + 2.4, 2.2, 2, main);
  }

  // Neck and collar under the chin.
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.roundRect(-5.4, 22, 10.8, 9, 3.4); ctx.fill();
  ctx.fillStyle = '#f8f4e8';
  ctx.beginPath(); ctx.moveTo(-6.4, 23); ctx.lineTo(0, 28.4); ctx.lineTo(6.4, 23); ctx.lineTo(6.4, 25.4); ctx.lineTo(0, 30.6); ctx.lineTo(-6.4, 25.4); ctx.closePath(); ctx.fill();
  line(ctx, look.accent, 1.1, [[-6, 25.4], [0, 30.3], [6, 25.4]]);

  // 2.5D: the head seats onto the shoulders with a soft contact shadow.
  const neckShadow = ctx.createRadialGradient(0, 27, 2, 0, 24, 23);
  neckShadow.addColorStop(0, '#0b17123d');
  neckShadow.addColorStop(1, '#0b171200');
  ctx.fillStyle = neckShadow;
  ctx.beginPath();
  ctx.ellipse(0, 24, 23, 10, 0, 0, TAU);
  ctx.fill();

  ctx.save();
  const squash = player.squash * 0.12 + (mood === 'sad' ? 0.04 : 0);
  // Grow and shrink smoothly at the ends of Giant Head.
  const size = player.giant > 0 ? 1 + (POWER_RULES.giantScale - 1) * Math.min(1, player.giant * 3, (POWER_RULES.giantTime - player.giant) * 5 + 0.2) : 1;
  ctx.scale((1 + squash) * size, (1 - squash) * size);
  // drawHead now carries the whole three-quarter turn itself, gear included.
  if (mirrored) {
    // The wet-roof reflection only needs the silhouette; the face would be
    // invisible at 20% alpha and would cost a second full head every frame.
    ellipse(ctx, 0, 1, 28.5, 30, look.dark);
    ellipse(ctx, 0, -5, 19, 15, main);
  } else {
    const gaze = Math.atan2(ball.y - player.y, ball.x - player.x);
    drawHead(ctx, id, {
      mood, time: reducedMotion ? 0 : time,
      // Facing the camera again; the eyes and a small head lean follow the ball.
      lookX: mood === 'sad' ? 0 : Math.cos(gaze) * 2.3,
      lookY: mood === 'sad' ? 2 : Math.sin(gaze) * 1.8,
      blink: !reducedMotion && mood !== 'shock' && (time + player.side * 2.3) % 4.6 < 0.12,
      motion: reducedMotion ? 0 : Math.max(-1, Math.min(1, player.vx / 280)),
      strain: Math.max(0, Math.min(1, player.squash * 1.6 + (player.stun > 0 ? 0.55 : 0))),
      charge: player.meter / 100,
      frozen: player.frozen > 0,
    });
  }
  ctx.restore();
  ctx.restore();
  if (mirrored) return;

  ctx.font = '600 10px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = court.label;
  const name = engine.mode === 'local' ? `PLAYER ${player.side + 1}`
    : engine.mode === 'online' ? (player.side === engine.onlineSide ? 'YOU' : engine.playerNames[player.side].trim().toUpperCase().slice(0, 16))
      : player.side === 0 ? 'YOU' : look.name.toUpperCase();
  ctx.fillText(name, player.x, 481);
}

function drawBall(ctx: CanvasRenderingContext2D, engine: GameEngine, reducedMotion: boolean) {
  const ball = engine.ball;
  const idle = engine.phase === 'ready';
  const x = ball.x;
  const y = ball.y + (idle && !reducedMotion ? Math.sin(engine.visualTime * 1.6) * 8 : 0);
  const r = PHYSICS.ballRadius;
  const height = Math.max(0, PHYSICS.floor - y);
  ellipse(ctx, x + 4, PHYSICS.floor + 1, Math.max(6, 18 - height * 0.025), 3.5, COURTS[engine.court].shadow);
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

  if (COURTS[engine.court].dark && !ball.mark && !ball.curve) {
    const halo = ctx.createRadialGradient(x, y, 8, x, y, 30);
    halo.addColorStop(0, '#fff6d080');
    halo.addColorStop(1, '#fff6d000');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 30, y - 30, 60, 60);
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
  court: CourtId;
}

const backgrounds = new WeakMap<GameEngine, BackgroundCache>();

function paintBackdrop(ctx: CanvasRenderingContext2D, court: CourtId, width: number) {
  if (court === 'courtyard') drawLandscape(ctx, width);
  else paintCourt(ctx, court, width);
}

// A small still of a court for the menus.
export function drawCourtPreview(ctx: CanvasRenderingContext2D, id: CourtId, width: number, height: number) {
  const court = COURTS[id];
  const scale = height / 430;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(0, -90);
  paintBackdrop(ctx, id, width / scale);
  if (id === 'courtyard') drawSkyMotion(ctx, width / scale, 0, true);
  drawCrowd(ctx, court, width / scale, 0, 0, true);
  drawNet(ctx, court, width / scale);
  ctx.restore();
}

function getBackground(engine: GameEngine, width: number, height: number, dpr: number, scale: number, offsetY: number) {
  const existing = backgrounds.get(engine);
  if (existing && existing.width === width && existing.height === height && existing.dpr === dpr && existing.scale === scale && existing.court === engine.court) return existing.canvas;
  // The detailed court is painted once per resize or court change, not sixty times a second.
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const context = canvas.getContext('2d', { alpha: false })!;
  context.fillStyle = COURTS[engine.court].sky;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.setTransform(dpr * scale, 0, 0, dpr * scale, 0, offsetY * dpr);
  paintBackdrop(context, engine.court, width / scale);
  backgrounds.set(engine, { canvas, width, height, dpr, scale, court: engine.court });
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
  const court = COURTS[engine.court];
  const motion = { width: width / scale, top: -offsetY / scale, time: engine.visualTime, energy: engine.crowd, still: reducedMotion };
  ctx.save();
  ctx.translate(-offsetX / scale, 0);
  if (engine.court === 'courtyard') drawSkyMotion(ctx, width / scale, engine.visualTime, reducedMotion);
  else drawBackdropMotion(ctx, engine.court, motion);
  drawCrowd(ctx, court, width / scale, engine.visualTime, engine.crowd, reducedMotion);
  ctx.restore();
  if (engine.court === 'neon' || engine.court === 'snow') {
    // Wet roof and ice both mirror the players.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-offsetX / scale, PHYSICS.floor + 3, width / scale, 90);
    ctx.clip();
    ctx.translate(0, PHYSICS.floor * 2 + 8);
    ctx.scale(1, -1);
    ctx.globalAlpha = 0.2;
    for (const player of engine.players) drawPlayer(ctx, engine, player, reducedMotion, true);
    ctx.restore();
  }
  drawSideNets(ctx, court, engine.width, offsetX / scale);
  drawNet(ctx, court, engine.width);
  drawPowerField(ctx, engine, reducedMotion);
  drawLesson(ctx, engine, reducedMotion);
  for (const player of engine.players) drawPlayer(ctx, engine, player, reducedMotion);
  for (const player of engine.players) drawPowerAura(ctx, engine, player, reducedMotion);
  drawBall(ctx, engine, reducedMotion);
  drawTouches(ctx, engine);
  ctx.save();
  ctx.translate(-offsetX / scale, 0);
  drawWeather(ctx, engine.court, motion);
  ctx.restore();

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
    ctx.fillStyle = court.dark ? '#fff8e6' : '#607253';
    ctx.fillText(engine.feedback, engine.width / 2, 160 - (1 - Math.min(1, engine.feedbackLife)) * 10);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}