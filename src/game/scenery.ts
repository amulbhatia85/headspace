import type { CourtId } from './courts';

const TAU = Math.PI * 2;
const LAMPS = [0.1, 0.32, 0.68, 0.9];
type Ctx = CanvasRenderingContext2D;
// Repeatable pseudo-random values, so a court looks the same on every device.
export const noise = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export function gradient(ctx: Ctx, from: number, to: number, stops: [number, string][]) {
  const fill = ctx.createLinearGradient(0, from, 0, to);
  for (const [at, color] of stops) fill.addColorStop(at, color);
  return fill;
}

export function blob(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

export function glow(ctx: Ctx, x: number, y: number, radius: number, color: string, alpha: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color + alpha);
  light.addColorStop(1, `${color}00`);
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function ridge(ctx: Ctx, width: number, base: number, height: number, step: number, seed: number, fill: string | CanvasGradient, snow = '') {
  const peaks: [number, number][] = [];
  for (let x = -step, i = 0; x < width + step * 2; x += step * (0.7 + noise(seed + i) * 0.6), i++) {
    peaks.push([x, base - height * (i % 2 ? 0.55 + noise(seed * 3 + i) * 0.45 : 0.08 + noise(seed * 5 + i) * 0.25)]);
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-step, base + 2);
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(width + step * 2, base + 2);
  ctx.fill();
  if (!snow) return;
  ctx.fillStyle = snow;
  for (let i = 1; i < peaks.length - 1; i += 2) {
    const [[lx, ly], [x, y], [rx, ry]] = [peaks[i - 1], peaks[i], peaks[i + 1]];
    const cut = 0.42;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rx - x) * cut, y + (ry - y) * cut);
    ctx.lineTo(x + (rx - x) * 0.22, y + (ry - y) * 0.3);
    ctx.lineTo(x + (rx - x) * 0.1, y + (ry - y) * 0.5);
    ctx.lineTo(x - (x - lx) * 0.12, y + (ly - y) * 0.3);
    ctx.lineTo(x - (x - lx) * cut, y + (ly - y) * cut);
    ctx.fill();
  }
}

interface Floor { far: string; near: string; edge: string; line: string; glow?: string; fleck?: string; pattern?: () => void }
export function drawFloor(ctx: Ctx, width: number, { far, near, edge, line, glow: shine, fleck, pattern }: Floor) {
  ctx.fillStyle = gradient(ctx, 386, 520, [[0, far], [0.38, near], [1, far]]);
  ctx.fillRect(0, 386, width, 180);
  ctx.fillStyle = edge;
  ctx.fillRect(0, 383, width, 4);
  pattern?.();
  ctx.save();
  if (shine) { ctx.shadowColor = shine; ctx.shadowBlur = 12; }
  ctx.strokeStyle = line;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(52, 401);
  ctx.lineTo(width - 52, 401);
  ctx.lineTo(width - 17, 496);
  ctx.lineTo(17, 496);
  ctx.closePath();
  ctx.moveTo(width / 2, 402);
  ctx.lineTo(width / 2, 520);
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(width / 2, 450, width * 0.103, 29, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
  if (fleck) {
    ctx.fillStyle = fleck;
    for (let i = 0; i < 220; i++) ctx.fillRect(noise(i) * width, 390 + noise(i + 500) * 128, i % 3 ? 1.4 : 2.6, 1.2);
  }
}

function palm(ctx: Ctx, x: number, base: number, scale: number, lean: number) {
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(scale * lean, scale);
  ctx.strokeStyle = '#4a2a45';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -70, 34, -128);
  ctx.stroke();
  ctx.fillStyle = '#3a2340';
  for (let i = 0; i < 7; i++) {
    const angle = -Math.PI * 1.08 + i * 0.4;
    const ex = 34 + Math.cos(angle) * 64;
    const ey = -128 + Math.sin(angle) * 30 + 26;
    ctx.beginPath();
    ctx.moveTo(34, -130);
    ctx.quadraticCurveTo(34 + Math.cos(angle) * 36, -128 + Math.sin(angle) * 56 - 10, ex, ey);
    ctx.quadraticCurveTo(34 + Math.cos(angle) * 30, -128 + Math.sin(angle) * 30 + 2, 34, -124);
    ctx.fill();
  }
  blob(ctx, 30, -122, 5, 5, '#6b3b33');
  blob(ctx, 39, -121, 5, 5, '#6b3b33');
  ctx.restore();
}

function paintBeach(ctx: Ctx, width: number) {
  ctx.fillStyle = gradient(ctx, -420, 305, [[0, '#2e2559'], [0.5, '#54407f'], [0.72, '#b5608a'], [0.88, '#f2906a'], [1, '#ffd28a']]);
  ctx.fillRect(0, -700, width, 1010);
  const sun = width * 0.7;
  glow(ctx, sun, 296, 260, '#ffdf9a', 'bb');
  blob(ctx, sun, 292, 50, 50, '#fff0bd');
  for (const [x, y, w] of [[0.16, 190, 130], [0.36, 232, 170], [0.86, 206, 150], [0.58, 168, 110]]) {
    ctx.globalAlpha = 0.55;
    blob(ctx, width * x, y, w, 6, '#ffb48c');
    blob(ctx, width * x + 34, y + 10, w * 0.62, 4.5, '#ffc99a');
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#7d4a7a';
  ctx.beginPath();
  ctx.moveTo(width * 0.02, 306);
  ctx.quadraticCurveTo(width * 0.13, 262, width * 0.22, 284);
  ctx.quadraticCurveTo(width * 0.29, 276, width * 0.36, 306);
  ctx.fill();
  ctx.fillStyle = gradient(ctx, 303, 384, [[0, '#f0a074'], [0.3, '#8a6ea5'], [1, '#3f6c97']]);
  ctx.fillRect(0, 303, width, 84);
  for (let i = 0; i < 26; i++) {
    const y = 306 + i * 2.7;
    const w = (10 + noise(i) * 52) * (1 - i / 60);
    ctx.globalAlpha = 0.75 - i * 0.018;
    ctx.fillStyle = '#ffe6ae';
    ctx.fillRect(sun - w / 2 + (noise(i + 40) - 0.5) * 26, y, w, 1.7);
  }
  ctx.globalAlpha = 1;
  palm(ctx, width * 0.03, 388, 1.25, 1);
  palm(ctx, width * 0.115, 384, 0.85, 1);
  palm(ctx, width * 0.975, 388, 1.3, -1);
  drawFloor(ctx, width, { far: '#dda873', near: '#f3cf9d', edge: '#b97f58', line: '#fffaf0', fleck: '#b8794f55' });
}

function paintNeon(ctx: Ctx, width: number) {
  ctx.fillStyle = gradient(ctx, -420, 386, [[0, '#080717'], [0.55, '#1a1440'], [0.85, '#4b2069'], [1, '#93306f']]);
  ctx.fillRect(0, -700, width, 1090);
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.2 + noise(i + 9) * 0.6;
    ctx.fillStyle = '#e6e2ff';
    ctx.fillRect(noise(i) * width, -380 + noise(i + 200) * 520, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  glow(ctx, width * 0.31, 140, 90, '#cfd2ff', '44');
  // A crescent, because a full moon looks too much like the ball.
  ctx.fillStyle = '#dfe0ff';
  ctx.beginPath();
  ctx.arc(width * 0.31, 140, 20, Math.PI * 0.42, Math.PI * 1.58);
  ctx.quadraticCurveTo(width * 0.31 - 14, 140, width * 0.31 + Math.cos(Math.PI * 0.42) * 20, 140 + Math.sin(Math.PI * 0.42) * 20);
  ctx.fill();
  for (const layer of [0, 1]) {
    let x = -20;
    for (let i = 0; x < width + 20; i++) {
      const seed = layer * 300 + i;
      const w = 46 + noise(seed) * (layer ? 62 : 48);
      const h = (layer ? 76 : 130) + noise(seed + 60) * (layer ? 110 : 130);
      const top = 386 - h;
      ctx.fillStyle = layer ? '#171238' : '#2a1c55';
      ctx.fillRect(x, top, w - 5, h);
      if (noise(seed + 7) > 0.6) ctx.fillRect(x + w * 0.4, top - 22, 3, 22);
      const lights = layer ? ['#ffd27a', '#6ee7f2', '#ff7fca'] : ['#7c5bb5', '#9a5fae', '#5c6bc0'];
      for (let wy = top + 9; wy < 372; wy += 12) for (let wx = x + 6; wx < x + w - 13; wx += 11) {
        const roll = noise(wx * 3.1 + wy * 7.7 + seed);
        if (roll < (layer ? 0.36 : 0.5)) {
          ctx.globalAlpha = 0.45 + roll;
          ctx.fillStyle = lights[Math.floor(roll * 30) % 3];
          ctx.fillRect(wx, wy, 5, 6);
        }
      }
      ctx.globalAlpha = 1;
      x += w;
    }
  }
  ctx.save();
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  // Abstract rooftop signs: a ball, a bolt and bars.
  const sign = (color: string, draw: () => void) => { ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 16; ctx.beginPath(); draw(); ctx.stroke(); ctx.stroke(); };
  const a = width * 0.14;
  sign('#ff5fc1', () => { ctx.arc(a, 232, 19, 0, TAU); ctx.moveTo(a - 19, 232); ctx.quadraticCurveTo(a, 218, a + 19, 232); ctx.moveTo(a, 213); ctx.quadraticCurveTo(a + 12, 232, a, 251); });
  const b = width * 0.85;
  sign('#4fe3ef', () => { ctx.moveTo(b + 6, 206); ctx.lineTo(b - 12, 234); ctx.lineTo(b + 2, 234); ctx.lineTo(b - 5, 258); ctx.lineTo(b + 15, 227); ctx.lineTo(b + 1, 227); ctx.closePath(); });
  const c = width * 0.66;
  sign('#ffc640', () => { for (let i = 0; i < 4; i++) { ctx.moveTo(c + i * 9, 276); ctx.lineTo(c + i * 9, 270 - [10, 22, 16, 28][i]); } });
  ctx.restore();
  glow(ctx, width * 0.5, 386, width * 0.42, '#ff4fb0', '30');
  drawFloor(ctx, width, { far: '#1b1740', near: '#2d2560', edge: '#38e0e8', line: '#5df0f4', glow: '#38e0e8' });
  ctx.globalAlpha = 0.16;
  for (const [x, color] of [[a, '#ff5fc1'], [b, '#4fe3ef'], [c + 14, '#ffc640'], [width * 0.4, '#ff5fc1']] as [number, string][]) {
    ctx.fillStyle = gradient(ctx, 388, 516, [[0, color], [1, `${color}00`]]);
    ctx.fillRect(x - 20, 388, 40, 130);
  }
  ctx.globalAlpha = 1;
}

function pine(ctx: Ctx, x: number, base: number, scale: number) {
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#5f4636';
  ctx.fillRect(-4, -14, 8, 14);
  for (let i = 0; i < 4; i++) {
    const y = -12 - i * 24;
    const half = 34 - i * 7;
    ctx.fillStyle = '#3e6b62';
    ctx.beginPath();
    ctx.moveTo(-half, y);
    ctx.lineTo(0, y - 40);
    ctx.lineTo(half, y);
    ctx.fill();
    ctx.fillStyle = '#f7fbfd';
    ctx.beginPath();
    ctx.moveTo(-half * 0.62, y - 15);
    ctx.lineTo(0, y - 40);
    ctx.lineTo(half * 0.62, y - 15);
    ctx.lineTo(half * 0.3, y - 19);
    ctx.lineTo(0, y - 12);
    ctx.lineTo(-half * 0.3, y - 19);
    ctx.fill();
  }
  ctx.restore();
}

function paintSnow(ctx: Ctx, width: number) {
  ctx.fillStyle = gradient(ctx, -420, 340, [[0, '#5f9bcb'], [0.55, '#9ccae8'], [1, '#f2f8fb']]);
  ctx.fillRect(0, -700, width, 1090);
  glow(ctx, width * 0.22, 130, 150, '#fffbe0', 'cc');
  blob(ctx, width * 0.22, 130, 27, 27, '#fffdee');
  ridge(ctx, width, 345, 205, 190, 4, gradient(ctx, 140, 345, [[0, '#86a9c9'], [1, '#c5dbea']]), '#f9fcfe');
  ridge(ctx, width, 360, 140, 130, 21, gradient(ctx, 220, 360, [[0, '#5f88ad'], [1, '#a5c5db']]), '#ffffff');
  ctx.fillStyle = '#eef6fa';
  ctx.beginPath();
  ctx.moveTo(0, 350);
  ctx.quadraticCurveTo(width * 0.25, 326, width * 0.5, 352);
  ctx.quadraticCurveTo(width * 0.78, 328, width, 346);
  ctx.lineTo(width, 390);
  ctx.lineTo(0, 390);
  ctx.fill();
  const cabin = width * 0.79;
  ctx.fillStyle = '#7d5238';
  ctx.fillRect(cabin, 318, 74, 44);
  ctx.strokeStyle = '#633f2a';
  ctx.lineWidth = 1.5;
  for (let y = 326; y < 362; y += 9) { ctx.beginPath(); ctx.moveTo(cabin, y); ctx.lineTo(cabin + 74, y); ctx.stroke(); }
  glow(ctx, cabin + 22, 338, 34, '#ffcf6b', 'aa');
  ctx.fillStyle = '#ffdc8a';
  ctx.fillRect(cabin + 13, 330, 18, 17);
  ctx.fillStyle = '#4d3222';
  ctx.fillRect(cabin + 47, 334, 15, 28);
  ctx.fillRect(cabin + 52, 284, 11, 22);
  ctx.fillStyle = '#fdfefe';
  ctx.beginPath();
  ctx.moveTo(cabin - 12, 322);
  ctx.lineTo(cabin + 37, 286);
  ctx.lineTo(cabin + 86, 322);
  ctx.lineTo(cabin + 80, 327);
  ctx.lineTo(cabin + 37, 297);
  ctx.lineTo(cabin - 6, 327);
  ctx.fill();
  for (const [x, scale] of [[0.04, 1.25], [0.105, 0.86], [0.17, 0.62], [0.9, 0.84], [0.96, 1.3], [0.73, 0.6]]) pine(ctx, width * x, 382, scale);
  drawFloor(ctx, width, { far: '#bcd9e8', near: '#e6f2f8', edge: '#8fb6cf', line: '#5c97c2', fleck: '#ffffffaa' });
  ctx.strokeStyle = '#ffffffa0';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    const x = noise(i + 70) * width;
    const y = 408 + noise(i + 90) * 98;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 30 + noise(i) * 50, y - 5);
    ctx.stroke();
  }
}

function paintStadium(ctx: Ctx, width: number) {
  ctx.fillStyle = gradient(ctx, -420, 386, [[0, '#050a16'], [0.6, '#0e1a30'], [1, '#1d3558']]);
  ctx.fillRect(0, -700, width, 1090);
  // Two tiers of spectators, painted once.
  const shirts = ['#d9513f', '#e8a33c', '#3f8fc9', '#e9ecf2', '#4da676', '#8a67c9'];
  for (const [top, rows, dim] of [[118, 6, 0.2], [236, 9, 0.36]] as [number, number, number][]) {
    ctx.fillStyle = '#14233c';
    ctx.fillRect(0, top - 14, width, rows * 14 + 30);
    for (let row = 0; row < rows; row++) {
      for (let x = (row % 2) * 6 - 4, i = 0; x < width + 8; x += 12.5, i++) {
        const seed = row * 400 + i + top;
        if (noise(seed) < 0.07) continue;
        const y = top + row * 14 + noise(seed + 3) * 3;
        ctx.globalAlpha = dim * (0.6 + row / rows * 0.4);
        ctx.fillStyle = shirts[Math.floor(noise(seed + 5) * 6)];
        ctx.fillRect(x - 4.5, y + 4, 9, 10);
        ctx.fillStyle = noise(seed + 8) > 0.5 ? '#e4bd97' : '#9c6a48';
        ctx.beginPath();
        ctx.arc(x, y, 3.8, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#26436f';
    ctx.fillRect(0, top + rows * 14 + 4, width, 10);
    ctx.fillStyle = '#ffd98a';
    for (let x = 12; x < width; x += 46) ctx.fillRect(x, top + rows * 14 + 7, 24, 3);
  }
  // Haze keeps the stands behind the ball.
  ctx.fillStyle = gradient(ctx, 100, 386, [[0, '#0e1a3066'], [1, '#1d355855']]);
  ctx.fillRect(0, 60, width, 326);
  for (const x of LAMPS) {
    const cx = width * x;
    ctx.strokeStyle = '#3a5680';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, 92);
    ctx.lineTo(cx, -700);
    ctx.stroke();
    glow(ctx, cx, 102, 110, '#e8f3ff', '77');
    ctx.fillStyle = '#2c4468';
    ctx.fillRect(cx - 38, 88, 76, 24);
    for (let i = 0; i < 5; i++) blob(ctx, cx - 28 + i * 14, 100, 5.2, 5.2, '#ffffff');
  }
  drawFloor(ctx, width, { far: '#245a9c', near: '#3f7fc4', edge: '#f0a63a', line: '#f7fbff' });
  for (let i = 0; i < 3; i++) glow(ctx, width * (0.22 + i * 0.28), 470, 190, '#ffffff', '2c');
}

export function paintCourt(ctx: Ctx, court: 'beach' | 'neon' | 'snow' | 'stadium', width: number) {
  ({ beach: paintBeach, neon: paintNeon, snow: paintSnow, stadium: paintStadium })[court](ctx, width);
  // Soft vignette, so the light gathers on the court.
  const shade = ctx.createRadialGradient(width / 2, 330, width * 0.3, width / 2, 330, width * 0.72);
  shade.addColorStop(0, '#0b142800');
  shade.addColorStop(1, court === 'snow' ? '#24506f33' : '#0b142866');
  ctx.fillStyle = shade;
  ctx.fillRect(0, -700, width, 1270);
}

export interface Motion { width: number; top: number; time: number; energy: number; still: boolean }

// Moving light and wildlife behind the players.
export function drawBackdropMotion(ctx: Ctx, court: CourtId, { width, time, energy, still }: Motion) {
  const t = still ? 2 : time;
  if (court === 'beach') {
    for (let i = 0; i < 34; i++) {
      const twinkle = Math.sin(t * (1.6 + noise(i) * 2) + i * 2.4);
      if (twinkle < 0.1) continue;
      ctx.globalAlpha = twinkle * 0.6;
      ctx.fillStyle = '#fff1cc';
      ctx.fillRect(noise(i + 5) * width, 312 + noise(i + 77) * 56, 9 + noise(i) * 14, 1.5);
    }
    ctx.globalAlpha = 1;
    const boat = ((t * 5 + width * 0.3) % (width + 160)) - 80;
    ctx.fillStyle = '#4c2d55';
    ctx.beginPath();
    ctx.moveTo(boat - 17, 312);
    ctx.lineTo(boat + 17, 312);
    ctx.lineTo(boat + 11, 320);
    ctx.lineTo(boat - 12, 320);
    ctx.fill();
    ctx.fillStyle = '#ffe9cf';
    ctx.beginPath();
    ctx.moveTo(boat, 278);
    ctx.lineTo(boat + 15, 309);
    ctx.lineTo(boat, 309);
    ctx.fill();
    ctx.strokeStyle = '#43284f';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const x = ((t * (17 + i * 4) + i * 290) % (width + 120)) - 60;
      const y = 112 + i * 23 + Math.sin(t * 0.8 + i) * 9;
      const flap = Math.sin(t * 5 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - flap);
      ctx.quadraticCurveTo(x - 5, y - 6, x, y);
      ctx.quadraticCurveTo(x + 5, y - 6, x + 12, y - flap);
      ctx.stroke();
    }
  } else if (court === 'neon') {
    const pulse = 0.5 + Math.sin(t * 2.4) * 0.5;
    glow(ctx, width * 0.14, 232, 74, '#ff5fc1', still || Math.sin(t * 23) > -0.96 ? '55' : '10');
    glow(ctx, width * 0.85, 232, 70, '#4fe3ef', pulse > 0.5 ? '55' : '3a');
    for (let i = 0; i < 3; i++) {
      const x = ((t * (34 + i * 13) + i * 420) % (width + 200)) - 100;
      const y = 92 + i * 37;
      blob(ctx, x, y, 8, 2.6, '#0d0a24');
      glow(ctx, x - 8, y, 13, '#ff4a4a', 'cc');
      glow(ctx, x + 8, y, 13, '#fff0b5', 'cc');
    }
  } else if (court === 'snow') {
    for (let i = 0; i < 5; i++) {
      const rise = (t * 0.14 + i / 5) % 1;
      ctx.globalAlpha = (1 - rise) * 0.5;
      blob(ctx, width * 0.79 + 58 + Math.sin(rise * 5 + i) * 8 + rise * 24, 280 - rise * 74, 6 + rise * 13, 5 + rise * 9, '#ffffff');
    }
    ctx.globalAlpha = 1;
  } else if (court === 'stadium') {
    for (const [i, at] of LAMPS.entries()) {
      const x = width * at;
      const aim = x + Math.sin(t * 0.5 + i * 1.8) * 150;
      const beam = ctx.createLinearGradient(0, 106, 0, 440);
      beam.addColorStop(0, energy > 0.5 ? '#fff3c94f' : '#e8f3ff33');
      beam.addColorStop(1, '#e8f3ff00');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - 30, 110);
      ctx.lineTo(x + 30, 110);
      ctx.lineTo(aim + 100, 440);
      ctx.lineTo(aim - 100, 440);
      ctx.fill();
    }
    // Camera flashes, more of them when the crowd is excited.
    if (!still) for (let i = 0; i < 3 + energy * 12; i++) {
      const beat = Math.floor(t * 5 + i * 0.37);
      if (noise(beat + i * 31) < 0.6) continue;
      // A thin star, so it can't be mistaken for the ball.
      const x = noise(beat * 3 + i) * width;
      const y = 125 + noise(beat + i * 7) * 210;
      ctx.strokeStyle = '#ffffffb0';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.lineTo(x + 7, y);
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x, y + 7);
      ctx.stroke();
    }
  }
}

// Weather in front of the court. Kept light so the ball always reads.
export function drawWeather(ctx: Ctx, court: CourtId, { width, top, time, energy, still }: Motion) {
  if (still) return;
  const span = 520 - top;
  if (court === 'snow') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 80; i++) {
      const size = 1.2 + noise(i) * 2.6;
      const y = top + ((noise(i + 20) * span + time * (22 + size * 15)) % span);
      const x = (((noise(i + 50) * width + Math.sin(time * 0.7 + i) * 22 + time * 9) % width) + width) % width;
      ctx.globalAlpha = 0.45 + size * 0.14;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, TAU);
      ctx.fill();
    }
  } else if (court === 'neon') {
    ctx.strokeStyle = '#a9d8ff';
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.27;
    ctx.beginPath();
    for (let i = 0; i < 64; i++) {
      const y = top + ((noise(i + 20) * span + time * (520 + noise(i) * 220)) % span);
      const x = (((noise(i + 50) * width - time * 70) % width) + width) % width;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2.4, y + 17);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 14; i++) {
      const age = (time * 1.7 + noise(i)) % 1;
      const beat = Math.floor(time * 1.7 + noise(i));
      ctx.globalAlpha = (1 - age) * 0.4;
      ctx.beginPath();
      ctx.ellipse(noise(i * 9 + beat) * width, 448 + noise(i * 5 + beat) * 66, 2 + age * 9, 1 + age * 2.6, 0, 0, TAU);
      ctx.stroke();
    }
  } else if (court === 'courtyard' || (court === 'stadium' && energy > 0.6)) {
    const colors = court === 'courtyard' ? ['#b5c48f', '#d9b979', '#9db38a'] : ['#ffd98a', '#e9ecf2', '#d9513f', '#3f8fc9'];
    const count = court === 'courtyard' ? 9 : 34;
    for (let i = 0; i < count; i++) {
      const speed = court === 'courtyard' ? 20 : 62;
      const y = top + ((noise(i + 20) * span + time * (speed + noise(i) * 20)) % span);
      const x = (((noise(i + 50) * width + time * 24 + Math.sin(time * 1.1 + i * 2) * 34) % width) + width) % width;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(time * 1.6 + i) * 1.4 + i);
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, court === 'courtyard' ? 2.5 : 3.4, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}
