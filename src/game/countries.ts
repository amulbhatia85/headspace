import type { CountryId } from './courts';
import { blob, drawFloor, glow, gradient, noise, ridge, type Motion } from './scenery';

// World tour courts: one landmark, its colors and its weather per country.
// Everything shares the court coordinates in scenery.ts: the floor starts at
// y 386 and the crowd covers roughly y 340 to 386.
const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;

function sky(ctx: Ctx, width: number, stops: [number, string][]) {
  ctx.fillStyle = gradient(ctx, -420, 386, stops);
  ctx.fillRect(0, -700, width, 1090);
}

function poly(ctx: Ctx, points: number[][], fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => { if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.closePath();
  ctx.fill();
}

function across(ctx: Ctx, x0: number, x1: number, stops: [number, string][]) {
  const fill = ctx.createLinearGradient(x0, 0, x1, 0);
  for (const [at, color] of stops) fill.addColorStop(at, color);
  return fill;
}

function stars(ctx: Ctx, width: number, count: number, time = 0) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = (0.25 + noise(i + 3) * 0.55) * (0.7 + 0.3 * Math.sin(time * (1 + noise(i)) + i));
    ctx.fillStyle = '#f4f1ff';
    ctx.fillRect(noise(i) * width, -380 + noise(i + 90) * 470, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
}

function onion(ctx: Ctx, cx: number, base: number, r: number, h: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.72, base);
  ctx.bezierCurveTo(cx - r * 1.28, base - h * 0.3, cx - r * 0.95, base - h * 0.78, cx, base - h);
  ctx.bezierCurveTo(cx + r * 0.95, base - h * 0.78, cx + r * 1.28, base - h * 0.3, cx + r * 0.72, base);
  ctx.closePath();
  ctx.fill();
}

function arch(ctx: Ctx, cx: number, base: number, half: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx - half, base);
  ctx.lineTo(cx - half, base - h * 0.55);
  ctx.quadraticCurveTo(cx - half, base - h, cx, base - h);
  ctx.quadraticCurveTo(cx + half, base - h, cx + half, base - h * 0.55);
  ctx.lineTo(cx + half, base);
  ctx.closePath();
  ctx.fill();
}

function hill(ctx: Ctx, width: number, base: number, height: number, wave: number, seed: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 400);
  for (let x = 0; x <= width + 20; x += 20) ctx.lineTo(x, base - height * (0.55 + 0.45 * Math.sin(x / wave + seed)) * (0.7 + 0.3 * Math.sin(x / (wave * 2.7) + seed * 3)));
  ctx.lineTo(width + 20, 400);
  ctx.fill();
}

// ---- India: dawn at the Taj Mahal
function paintIndia(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#6f9fcf'], [0.55, '#bccadb'], [0.82, '#f6c7a6'], [1, '#ffe1b0']]);
  glow(ctx, w * 0.28, 300, 220, '#ffd49a', 'aa');
  blob(ctx, w * 0.28, 300, 32, 32, '#fff1d6');
  hill(ctx, w, 352, 30, 140, 2, '#d8b9b4');
  for (let x = 12; x < w; x += 26) {
    const h = 26 + noise(x) * 20;
    ctx.fillStyle = noise(x + 4) > 0.5 ? '#3f6b46' : '#4e7a4f';
    ctx.beginPath();
    ctx.moveTo(x, 362 - h);
    ctx.quadraticCurveTo(x + h * 0.2, 362 - h * 0.4, x, 364);
    ctx.quadraticCurveTo(x - h * 0.2, 362 - h * 0.4, x, 362 - h);
    ctx.fill();
  }
  const cx = w * 0.72;
  const marble = (x0: number, x1: number) => across(ctx, x0, x1, [[0, '#fffaf2'], [0.6, '#f3e7da'], [1, '#dcc8b6']]);
  for (const s of [-1, 1]) {
    const x = cx + s * 152;
    poly(ctx, [[x - 8, 346], [x - 6, 214], [x + 6, 214], [x + 8, 346]], marble(x - 8, x + 8));
    ctx.fillStyle = '#d6c2ae';
    for (const y of [250, 288, 322]) ctx.fillRect(x - 10, y, 20, 3.5);
    onion(ctx, x, 216, 9, 24, marble(x - 9, x + 9));
  }
  ctx.fillStyle = '#ecdfd0';
  ctx.fillRect(cx - 178, 340, 356, 26);
  ctx.fillStyle = '#d6c2ae';
  ctx.fillRect(cx - 178, 340, 356, 3);
  poly(ctx, [[cx - 94, 341], [cx - 94, 286], [cx - 82, 272], [cx + 82, 272], [cx + 94, 286], [cx + 94, 341]], marble(cx - 94, cx + 94));
  arch(ctx, cx, 341, 27, 60, '#d9c5af');
  arch(ctx, cx, 341, 20, 50, '#b59e88');
  for (const s of [-1, 1]) for (const base of [312, 340]) {
    arch(ctx, cx + s * 58, base, 11, 22, '#d0bba5');
    arch(ctx, cx + s * 58, base, 7, 17, '#a99079');
  }
  ctx.fillStyle = '#efe3d6';
  ctx.fillRect(cx - 44, 250, 88, 23);
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#e2d2c2';
    ctx.fillRect(cx + s * 66 - 10, 256, 20, 17);
    onion(ctx, cx + s * 66, 257, 13, 28, marble(cx + s * 66 - 13, cx + s * 66 + 13));
  }
  onion(ctx, cx, 252, 60, 114, marble(cx - 62, cx + 62));
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, 140);
  ctx.lineTo(cx, 122);
  ctx.stroke();
  blob(ctx, cx, 128, 3.4, 3.4, '#d8b25a');
  drawFloor(ctx, w, { far: '#b05a3a', near: '#cf7f57', edge: '#7e3820', line: '#fff3e2', fleck: '#6e2a1240' });
}

// ---- Japan: Mount Fuji, a torii gate and cherry blossom
function cherry(ctx: Ctx, x: number, base: number, s: number) {
  ctx.strokeStyle = '#5b3a2e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 8 * s;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x + 6 * s, base - 40 * s, x - 4 * s, base - 70 * s);
  ctx.moveTo(x + 2 * s, base - 45 * s);
  ctx.quadraticCurveTo(x + 24 * s, base - 60 * s, x + 34 * s, base - 82 * s);
  ctx.stroke();
  const pinks = ['#f4b2c6', '#f9cfdb', '#ec9cb5', '#fbe0e8'];
  for (let i = 0; i < 18; i++) {
    blob(ctx, x + (noise(i + x) - 0.4) * 96 * s, base - 84 * s + (noise(i * 3 + x) - 0.5) * 52 * s, (15 + noise(i * 7) * 10) * s, (12 + noise(i * 5) * 8) * s, pinks[i % 4]);
  }
}

function paintJapan(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#7aa6d6'], [0.6, '#cbc5dc'], [0.85, '#f4c3b2'], [1, '#ffdcaa']]);
  glow(ctx, w * 0.8, 175, 120, '#ff8a6a', '66');
  blob(ctx, w * 0.8, 175, 46, 46, '#e8553b');
  const cx = w * 0.3;
  ctx.fillStyle = gradient(ctx, 150, 372, [[0, '#5a6ba9'], [1, '#93a0cc']]);
  ctx.beginPath();
  ctx.moveTo(cx - 380, 372);
  ctx.quadraticCurveTo(cx - 150, 250, cx - 46, 150);
  ctx.lineTo(cx + 46, 150);
  ctx.quadraticCurveTo(cx + 150, 250, cx + 380, 372);
  ctx.fill();
  poly(ctx, [[cx - 46, 150], [cx + 46, 150], [cx + 72, 178], [cx + 98, 206], [cx + 72, 198], [cx + 50, 216], [cx + 27, 200], [cx + 5, 222], [cx - 19, 202], [cx - 44, 218], [cx - 67, 198], [cx - 94, 207], [cx - 70, 178]], '#f6f8fd');
  poly(ctx, [[cx + 6, 150], [cx + 46, 150], [cx + 72, 178], [cx + 98, 206], [cx + 72, 198], [cx + 50, 216], [cx + 27, 200], [cx + 5, 222]], '#d9e0f0');
  ridge(ctx, w, 368, 54, 110, 7, '#7c8fa8');
  hill(ctx, w, 372, 22, 80, 1, '#6f8a74');
  const tx = w * 0.72;
  ctx.fillStyle = '#d23d2a';
  ctx.fillRect(tx - 64, 230, 13, 140);
  ctx.fillRect(tx + 51, 230, 13, 140);
  ctx.fillRect(tx - 82, 254, 164, 10);
  ctx.fillRect(tx - 90, 232, 180, 9);
  ctx.fillRect(tx - 5, 240, 10, 16);
  ctx.fillStyle = '#2a1d1d';
  ctx.beginPath();
  ctx.moveTo(tx - 108, 218);
  ctx.quadraticCurveTo(tx, 234, tx + 108, 218);
  ctx.lineTo(tx + 100, 232);
  ctx.quadraticCurveTo(tx, 245, tx - 100, 232);
  ctx.closePath();
  ctx.fill();
  cherry(ctx, w * 0.05, 372, 1.3);
  cherry(ctx, w * 0.95, 372, 1.2);
  cherry(ctx, w * 0.56, 372, 0.9);
  drawFloor(ctx, w, {
    far: '#c48c56', near: '#e2b47c', edge: '#875629', line: '#fffaf0',
    pattern: () => { ctx.fillStyle = '#8c5a2c2c'; for (let y = 396; y < 522; y += 14) ctx.fillRect(0, y, w, 1.4); },
  });
}

// ---- Brazil: Sugarloaf, the bay and a Copacabana-wave floor
function paintBrazil(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#2b8be0'], [0.7, '#79c4f0'], [1, '#c8ecf6']]);
  glow(ctx, w * 0.5, 40, 200, '#ffffff', '55');
  ctx.fillStyle = gradient(ctx, 292, 386, [[0, '#35bccd'], [1, '#1d7fae']]);
  ctx.fillRect(0, 292, w, 96);
  const x = w * 0.18;
  ctx.fillStyle = across(ctx, x - 120, x + 90, [[0, '#8f9b97'], [0.45, '#6f8b6f'], [1, '#3f7a46']]);
  ctx.beginPath();
  ctx.moveTo(x - 122, 334);
  ctx.bezierCurveTo(x - 112, 118, x + 60, 108, x + 92, 334);
  ctx.fill();
  ctx.fillStyle = '#4a8a4c';
  ctx.beginPath();
  ctx.moveTo(x + 60, 334);
  ctx.bezierCurveTo(x + 84, 232, x + 196, 228, x + 232, 334);
  ctx.fill();
  ctx.strokeStyle = '#2f3a3a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 14, 148);
  ctx.lineTo(x + 140, 244);
  ctx.stroke();
  ctx.fillStyle = '#5f9a55';
  ctx.beginPath();
  ctx.moveTo(w * 0.56, 340);
  ctx.bezierCurveTo(w * 0.66, 200, w * 0.86, 160, w * 1.02, 300);
  ctx.lineTo(w * 1.02, 340);
  ctx.fill();
  const colors = ['#f2c14e', '#e8553b', '#3fa4e8', '#f6f0e0', '#7bc96f', '#e88ab0', '#f08a3c'];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 18; i++) {
    const hx = w * 0.6 + i * 15 + (row % 2) * 7;
    const top = 322 - row * 14 - Math.sin((hx - w * 0.6) / 90) * 30;
    if (hx > w * 1.0) continue;
    ctx.fillStyle = colors[Math.floor(noise(row * 40 + i) * colors.length)];
    ctx.fillRect(hx, top, 13, 15);
    ctx.fillStyle = '#2a3a4a88';
    ctx.fillRect(hx + 3, top + 4, 3, 4);
  }
  drawFloor(ctx, w, {
    far: '#e6dbc6', near: '#f8f2e6', edge: '#b9a888', line: '#f4b60f',
    pattern: () => {
      ctx.strokeStyle = '#26282b52';
      ctx.lineWidth = 5;
      for (let y = 398; y < 530; y += 25) {
        ctx.beginPath();
        for (let px = 0; px <= w; px += 8) ctx.lineTo(px, y + Math.sin(px / 30 + y * 0.7) * 7);
        ctx.stroke();
      }
    },
  });
}

// ---- USA: New York at dusk and the Statue of Liberty
function paintUsa(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#121a3e'], [0.5, '#363672'], [0.8, '#b05f7c'], [1, '#f29a5c']]);
  stars(ctx, w, 40);
  ctx.fillStyle = gradient(ctx, 330, 386, [[0, '#3a3466'], [1, '#22244a']]);
  ctx.fillRect(0, 330, w, 56);
  for (const [layer, color] of [[0, '#2c2b5a'], [1, '#1a1b3a']] as [number, string][]) {
    for (let x = w * 0.32, i = 0; x < w + 30; i++) {
      const bw = 26 + noise(i + layer * 50) * 34;
      const h = (layer ? 60 : 100) + noise(i * 3 + layer * 9) * (layer ? 90 : 120);
      ctx.fillStyle = color;
      ctx.fillRect(x, 372 - h, bw - 3, h);
      if (layer) for (let wy = 380 - h; wy < 366; wy += 9) for (let wx = x + 4; wx < x + bw - 8; wx += 7) {
        if (noise(wx * 1.3 + wy * 2.1) < 0.42) { ctx.fillStyle = noise(wx + wy) > 0.3 ? '#ffd27a' : '#9fd0ff'; ctx.fillRect(wx, wy, 3, 4); }
      }
      x += bw;
    }
  }
  const e = w * 0.62;
  ctx.fillStyle = '#23224a';
  for (const [half, top] of [[32, 180], [22, 150], [14, 122], [6, 96]]) ctx.fillRect(e - half, top, half * 2, 372 - top);
  ctx.fillRect(e - 1.5, 46, 3, 50);
  const c = w * 0.75;
  ctx.fillStyle = '#23224a';
  ctx.fillRect(c - 22, 196, 44, 176);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#c9ccd6' : '#a9adbb';
    ctx.beginPath();
    ctx.arc(c, 196 - i * 14, 20 - i * 4.5, Math.PI, TAU);
    ctx.fill();
  }
  ctx.fillRect(c - 1, 118, 2, 32);
  const s = w * 0.15;
  ctx.fillStyle = '#2b3355';
  ctx.beginPath();
  ctx.ellipse(s, 350, 90, 14, 0, 0, TAU);
  ctx.fill();
  poly(ctx, [[s - 28, 348], [s - 22, 296], [s + 22, 296], [s + 28, 348]], '#3c4a6a');
  const copper = across(ctx, s - 16, s + 16, [[0, '#6fb2a6'], [1, '#3e7f78']]);
  poly(ctx, [[s - 15, 297], [s - 8, 220], [s + 9, 220], [s + 15, 297]], copper);
  blob(ctx, s, 211, 8, 9, '#5fa197');
  ctx.strokeStyle = '#5fa197';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(s + i * 3, 204); ctx.lineTo(s + i * 6, 194); ctx.stroke(); }
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s + 6, 226);
  ctx.lineTo(s + 15, 172);
  ctx.stroke();
  poly(ctx, [[s - 14, 240], [s - 4, 236], [s - 4, 256], [s - 14, 258]], '#4c8f86');
  drawFloor(ctx, w, {
    far: '#b0743e', near: '#d6a063', edge: '#5e3417', line: '#ffffff',
    pattern: () => { ctx.fillStyle = '#6a3d1a26'; for (let x = 0; x < w; x += 22) ctx.fillRect(x, 386, 1.4, 140); },
  });
}

// ---- UK: Westminster, the big wheel and a grass court
function paintUk(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#8796a6'], [0.6, '#c3ccd4'], [1, '#e6e8e6']]);
  for (let i = 0; i < 9; i++) blob(ctx, noise(i + 7) * w, -60 + noise(i + 30) * 200, 110 + noise(i) * 90, 26 + noise(i + 2) * 16, '#dfe3e7');
  ctx.fillStyle = '#7c8a90';
  ctx.fillRect(0, 336, w, 50);
  const cx = w * 0.8;
  const cy = 222;
  ctx.strokeStyle = '#dfe4e8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 54, 372);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + 8, 372);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 110, 0, TAU);
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 122, cy + Math.sin(a) * 122); }
  ctx.stroke();
  blob(ctx, cx, cy, 9, 9, '#c9d0d6');
  const stone = '#cdaa6c';
  ctx.fillStyle = stone;
  ctx.fillRect(w * 0.04, 300, w * 0.36, 72);
  ctx.fillStyle = '#b58f54';
  for (let x = w * 0.04; x < w * 0.4; x += 9) ctx.fillRect(x, 308, 2, 60);
  for (let x = w * 0.04; x < w * 0.4; x += 22) poly(ctx, [[x, 300], [x + 4, 284], [x + 8, 300]], stone);
  const b = w * 0.34;
  ctx.fillStyle = across(ctx, b - 22, b + 22, [[0, '#dcbb7d'], [0.6, '#c9a462'], [1, '#a9854a']]);
  ctx.fillRect(b - 22, 150, 44, 222);
  ctx.fillStyle = '#d9b676';
  ctx.fillRect(b - 28, 150, 56, 56);
  blob(ctx, b, 178, 21, 21, '#3a2e1e');
  blob(ctx, b, 178, 18, 18, '#f6f1e0');
  ctx.strokeStyle = '#2a2116';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(b, 178);
  ctx.lineTo(b, 165);
  ctx.moveTo(b, 178);
  ctx.lineTo(b + 9, 182);
  ctx.stroke();
  ctx.fillStyle = '#b99456';
  ctx.fillRect(b - 24, 120, 48, 30);
  ctx.fillStyle = '#7e6232';
  for (const x of [-14, 0, 14]) ctx.fillRect(b + x - 4, 126, 8, 20);
  poly(ctx, [[b - 26, 121], [b, 52], [b + 26, 121]], '#3f4a40');
  ctx.fillStyle = '#d9b14a';
  ctx.fillRect(b - 1.5, 38, 3, 16);
  drawFloor(ctx, w, {
    far: '#3d8a3a', near: '#58a84e', edge: '#2c662a', line: '#ffffff',
    pattern: () => { ctx.fillStyle = '#ffffff16'; for (let x = 0; x < w; x += 120) ctx.fillRect(x, 386, 60, 140); },
  });
}

// ---- France: Paris rooftops and the Eiffel Tower at night
function paintFrance(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#141a42'], [0.55, '#2e3378'], [0.85, '#87598f'], [1, '#e2988a']]);
  stars(ctx, w, 50);
  const cx = w * 0.74;
  glow(ctx, cx, 230, 190, '#ffb84a', '33');
  const tower = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 96, 372);
    ctx.quadraticCurveTo(cx - 40, 250, cx - 14, 112);
    ctx.lineTo(cx - 6, 62);
    ctx.lineTo(cx + 6, 62);
    ctx.lineTo(cx + 14, 112);
    ctx.quadraticCurveTo(cx + 40, 250, cx + 96, 372);
    ctx.lineTo(cx + 62, 372);
    ctx.quadraticCurveTo(cx, 280, cx - 62, 372);
    ctx.closePath();
  };
  tower();
  ctx.fillStyle = gradient(ctx, 60, 372, [[0, '#f2c86a'], [1, '#c77a2e']]);
  ctx.fill();
  ctx.save();
  tower();
  ctx.clip();
  ctx.strokeStyle = '#6b3a1a77';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = -30; i < 30; i++) { ctx.moveTo(cx + i * 9, 60); ctx.lineTo(cx + i * 9 + 320, 380); ctx.moveTo(cx + i * 9, 60); ctx.lineTo(cx + i * 9 - 320, 380); }
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#7a4520';
  ctx.fillRect(cx - 54, 282, 108, 7);
  ctx.fillRect(cx - 28, 202, 56, 6);
  ctx.fillRect(cx - 13, 122, 26, 5);
  ctx.strokeStyle = '#c8873a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, 62);
  ctx.lineTo(cx, 30);
  ctx.stroke();
  for (let x = -10, i = 0; x < w + 20; i++) {
    const bw = 50 + noise(i) * 40;
    const h = 30 + noise(i + 9) * 34;
    const top = 372 - h;
    ctx.fillStyle = '#2f2a55';
    ctx.fillRect(x, top, bw - 2, h);
    poly(ctx, [[x - 2, top + 1], [x + 8, top - 18], [x + bw - 12, top - 18], [x + bw, top + 1]], '#454f72');
    ctx.fillStyle = '#3a4466';
    ctx.fillRect(x + bw * 0.3, top - 28, 6, 12);
    for (let wx = x + 7; wx < x + bw - 10; wx += 12) if (noise(wx + i) < 0.55) { ctx.fillStyle = '#ffc977'; ctx.fillRect(wx, top + 8, 5, 8); }
    for (let wx = x + 9; wx < x + bw - 14; wx += 16) if (noise(wx * 3) < 0.4) { ctx.fillStyle = '#ffd99a'; ctx.fillRect(wx, top - 11, 4, 6); }
    x += bw;
  }
  drawFloor(ctx, w, { far: '#b24f28', near: '#cf6a3a', edge: '#743014', line: '#fff4ea', fleck: '#74301433' });
}

// ---- Egypt: the pyramids and dunes
function pyramid(ctx: Ctx, cx: number, base: number, half: number, h: number) {
  poly(ctx, [[cx - half, base], [cx, base - h], [cx + half * 0.25, base]], '#efc47e');
  poly(ctx, [[cx + half * 0.25, base], [cx, base - h], [cx + half, base]], '#bf8545');
  ctx.strokeStyle = '#a8743c55';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = base - h + 10; y < base; y += 9) {
    const t = (y - (base - h)) / h;
    ctx.moveTo(cx - half * t, y);
    ctx.lineTo(cx + half * t, y);
  }
  ctx.stroke();
}

function paintEgypt(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#e49a52'], [0.6, '#f6cc88'], [1, '#fde9c2']]);
  glow(ctx, w * 0.62, 140, 170, '#fff1c0', 'dd');
  blob(ctx, w * 0.62, 140, 38, 38, '#fffbe8');
  hill(ctx, w, 356, 40, 170, 4, '#eab97a');
  pyramid(ctx, w * 0.15, 364, 150, 196);
  pyramid(ctx, w * 0.35, 364, 98, 128);
  pyramid(ctx, w * 0.86, 364, 124, 158);
  hill(ctx, w, 372, 22, 110, 9, '#e2ac6a');
  drawFloor(ctx, w, { far: '#d6a462', near: '#ecc58a', edge: '#9a6830', line: '#fff6e2', fleck: '#a8763e55' });
}

// ---- China: the Great Wall in the mist, and a pagoda
function paintChina(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#a6c4c6'], [0.6, '#dfe6dc'], [1, '#f3eee0']]);
  glow(ctx, w * 0.5, 120, 240, '#fff6e0', '88');
  ridge(ctx, w, 330, 190, 150, 11, '#a7bcb6');
  ctx.fillStyle = gradient(ctx, 240, 330, [[0, '#ffffff00'], [1, '#f3f0e6cc']]);
  ctx.fillRect(0, 240, w, 92);
  const wall = (x: number) => 296 + Math.sin(x / 95) * 30 + Math.sin(x / 41) * 9;
  hill(ctx, w, 372, 60, 95, 0, '#6f9488');
  ctx.strokeStyle = '#ad9474';
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let x = 0; x <= w * 0.62; x += 6) ctx.lineTo(x, wall(x));
  ctx.stroke();
  ctx.fillStyle = '#c9b293';
  for (let x = 0; x <= w * 0.62; x += 9) ctx.fillRect(x, wall(x) - 10, 5, 5);
  for (const x of [w * 0.08, w * 0.3, w * 0.52]) {
    const y = wall(x);
    ctx.fillStyle = '#b49c7c';
    ctx.fillRect(x - 13, y - 30, 26, 30);
    ctx.fillStyle = '#7f6a52';
    ctx.fillRect(x - 4, y - 20, 8, 10);
    ctx.fillStyle = '#c9b293';
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 13 + i * 7, y - 36, 5, 6);
  }
  const p = w * 0.82;
  for (let i = 0; i < 5; i++) {
    const half = 40 - i * 6;
    const base = 370 - i * 44;
    ctx.fillStyle = '#b8352c';
    ctx.fillRect(p - half * 0.66, base - 30, half * 1.32, 30);
    ctx.fillStyle = '#2f5a4c';
    ctx.beginPath();
    ctx.moveTo(p - half - 16, base - 32);
    ctx.quadraticCurveTo(p - half, base - 30, p - half * 0.55, base - 44);
    ctx.lineTo(p + half * 0.55, base - 44);
    ctx.quadraticCurveTo(p + half, base - 30, p + half + 16, base - 32);
    ctx.lineTo(p + half + 2, base - 26);
    ctx.lineTo(p - half - 2, base - 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#d6aa3a';
  ctx.fillRect(p - 1.5, 126, 3, 32);
  drawFloor(ctx, w, { far: '#a32c24', near: '#c44538', edge: '#6a1812', line: '#f5cf62' });
}

// ---- Italy: the Colosseum and cypress hills
function paintItaly(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#82b2dc'], [0.6, '#cfd9de'], [1, '#f9dcb0']]);
  glow(ctx, w * 0.9, 130, 160, '#fff0c8', '99');
  hill(ctx, w, 336, 50, 160, 2, '#aebd82');
  hill(ctx, w, 362, 36, 110, 5, '#8ea362');
  for (const [x, h] of [[0.04, 120], [0.08, 96], [0.12, 130], [0.28, 84], [0.31, 104]]) {
    const cx = w * x;
    ctx.fillStyle = '#35532f';
    ctx.beginPath();
    ctx.moveTo(cx, 370 - h);
    ctx.quadraticCurveTo(cx + 14, 370 - h * 0.45, cx, 372);
    ctx.quadraticCurveTo(cx - 14, 370 - h * 0.45, cx, 370 - h);
    ctx.fill();
  }
  ctx.strokeStyle = '#5b4030';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, 372);
  ctx.quadraticCurveTo(w * 0.2 + 8, 320, w * 0.2 - 4, 280);
  ctx.stroke();
  blob(ctx, w * 0.2, 276, 58, 20, '#4f6b3f');
  blob(ctx, w * 0.2 + 20, 268, 40, 14, '#5c7a49');
  const cx = w * 0.72;
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 190, 372);
    ctx.lineTo(cx - 190, 178);
    ctx.quadraticCurveTo(cx - 60, 166, cx + 70, 174);
    ctx.lineTo(cx + 70, 198);
    ctx.lineTo(cx + 108, 200);
    ctx.lineTo(cx + 118, 232);
    ctx.lineTo(cx + 158, 236);
    ctx.lineTo(cx + 166, 280);
    ctx.lineTo(cx + 190, 284);
    ctx.lineTo(cx + 190, 372);
    ctx.closePath();
  };
  shape();
  ctx.fillStyle = across(ctx, cx - 190, cx + 190, [[0, '#c9ae86'], [0.35, '#e3cca6'], [1, '#c0a27a']]);
  ctx.fill();
  ctx.save();
  shape();
  ctx.clip();
  for (const [top, bottom] of [[300, 372], [244, 298], [190, 242]]) {
    ctx.fillStyle = '#b89a72';
    ctx.fillRect(cx - 190, top - 4, 380, 4);
    for (let x = cx - 184; x < cx + 186; x += 29) {
      const squeeze = 1 - Math.abs(x - cx) / 420;
      arch(ctx, x + 11, bottom - 3, 9 * squeeze, bottom - top - 12, '#7a6244');
    }
  }
  ctx.fillStyle = '#b89a72';
  for (let x = cx - 180; x < cx + 186; x += 29) ctx.fillRect(x + 8, 176, 7, 9);
  ctx.restore();
  drawFloor(ctx, w, {
    far: '#b5643c', near: '#cf7f52', edge: '#7c3d1d', line: '#fff3e4',
    pattern: () => { ctx.fillStyle = '#7c3d1d30'; for (let x = 0; x < w; x += 34) ctx.fillRect(x, 386, 1.4, 140); for (let y = 400; y < 526; y += 24) ctx.fillRect(0, y, w, 1.4); },
  });
}

// ---- Kenya: savanna, acacias and Kilimanjaro
function acacia(ctx: Ctx, x: number, base: number, s: number) {
  ctx.strokeStyle = '#3b2a1c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6 * s;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x + 4 * s, base - 50 * s);
  ctx.lineTo(x - 22 * s, base - 76 * s);
  ctx.moveTo(x + 4 * s, base - 50 * s);
  ctx.lineTo(x + 30 * s, base - 80 * s);
  ctx.stroke();
  blob(ctx, x + 4 * s, base - 86 * s, 74 * s, 14 * s, '#3f4a24');
  blob(ctx, x + 10 * s, base - 92 * s, 56 * s, 10 * s, '#56622e');
}

function paintKenya(ctx: Ctx, w: number) {
  sky(ctx, w, [[0, '#e47f3a'], [0.55, '#f6b35c'], [1, '#fde0a0']]);
  glow(ctx, w * 0.66, 250, 200, '#fff0c8', 'aa');
  blob(ctx, w * 0.66, 250, 68, 68, '#fff1cc');
  const cx = w * 0.26;
  ctx.fillStyle = gradient(ctx, 168, 362, [[0, '#8a76a3'], [1, '#b08fa6']]);
  ctx.beginPath();
  ctx.moveTo(cx - 340, 362);
  ctx.quadraticCurveTo(cx - 140, 188, cx - 40, 170);
  ctx.lineTo(cx + 60, 168);
  ctx.quadraticCurveTo(cx + 170, 198, cx + 350, 362);
  ctx.fill();
  poly(ctx, [[cx - 40, 170], [cx + 60, 168], [cx + 96, 182], [cx + 70, 190], [cx + 48, 182], [cx + 24, 196], [cx, 184], [cx - 22, 194], [cx - 46, 182], [cx - 76, 190]], '#f6eef0');
  ctx.fillStyle = gradient(ctx, 330, 386, [[0, '#d7ad52'], [1, '#b98c3a']]);
  ctx.fillRect(0, 330, w, 56);
  ctx.strokeStyle = '#a07a30';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 160; i++) { const x = noise(i) * w; const y = 334 + noise(i + 70) * 34; ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 7); }
  ctx.stroke();
  acacia(ctx, w * 0.07, 372, 1.2);
  acacia(ctx, w * 0.46, 362, 0.8);
  acacia(ctx, w * 0.92, 372, 1.1);
  drawFloor(ctx, w, { far: '#a34f30', near: '#c26a42', edge: '#6a2c14', line: '#fff2e0', fleck: '#6a2c1444' });
}

const painters: Record<CountryId, (ctx: Ctx, width: number) => void> = {
  india: paintIndia, japan: paintJapan, brazil: paintBrazil, usa: paintUsa, uk: paintUk,
  france: paintFrance, egypt: paintEgypt, china: paintChina, italy: paintItaly, kenya: paintKenya,
};

export function paintCountry(ctx: Ctx, court: CountryId, width: number) {
  painters[court](ctx, width);
  const shade = ctx.createRadialGradient(width / 2, 330, width * 0.32, width / 2, 330, width * 0.74);
  shade.addColorStop(0, '#0b142800');
  shade.addColorStop(1, court === 'usa' || court === 'france' ? '#0b142866' : '#3a281833');
  ctx.fillStyle = shade;
  ctx.fillRect(0, -700, width, 1270);
}

function giraffe(ctx: Ctx, x: number, base: number, s: number, step: number) {
  ctx.strokeStyle = '#3b2a1c';
  ctx.fillStyle = '#3b2a1c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  for (const [hip, phase] of [[-16, 0], [-10, Math.PI], [12, Math.PI], [18, 0]]) {
    const swing = Math.sin(step + phase) * 6 * s;
    ctx.moveTo(x + hip * s, base - 46 * s);
    ctx.lineTo(x + hip * s + swing, base);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, base - 50 * s, 24 * s, 11 * s, -0.12, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(x + 18 * s, base - 56 * s);
  ctx.lineTo(x + 32 * s, base - 112 * s + Math.sin(step * 0.5) * 2 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + 38 * s, base - 114 * s, 9 * s, 4.5 * s, 0.3, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x + 31 * s, base - 116 * s);
  ctx.lineTo(x + 30 * s, base - 124 * s);
  ctx.moveTo(x - 23 * s, base - 50 * s);
  ctx.lineTo(x - 30 * s, base - 30 * s);
  ctx.stroke();
}

function bird(ctx: Ctx, x: number, y: number, flap: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - flap);
  ctx.quadraticCurveTo(x - 4, y - 5, x, y);
  ctx.quadraticCurveTo(x + 4, y - 5, x + 10, y - flap);
  ctx.stroke();
}

// Moving parts behind the players.
export function countryMotion(ctx: Ctx, court: CountryId, { width: w, time, still }: Motion) {
  const t = still ? 3 : time;
  if (court === 'india') {
    const colors = ['#e63e6d', '#f6a21a', '#2e9bd6', '#43b35b', '#8a4fd1'];
    for (let i = 0; i < 5; i++) {
      const x = w * (0.07 + i * 0.21) + Math.sin(t * 0.4 + i) * 30;
      const y = 150 + (i % 3) * 38 + Math.sin(t * 0.9 + i * 2) * 12;
      ctx.strokeStyle = '#3a2a2a40';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + 14);
      ctx.quadraticCurveTo(x - 20, y + 120, x - 70, 370);
      ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t * 1.3 + i) * 0.25);
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(11, 0);
      ctx.lineTo(0, 15);
      ctx.lineTo(-11, 0);
      ctx.closePath();
      ctx.fillStyle = colors[i];
      ctx.fill();
      ctx.strokeStyle = '#ffffffaa';
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(0, 15);
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.stroke();
      ctx.restore();
    }
  } else if (court === 'brazil') {
    const x = w * 0.18;
    const u = (Math.sin(t * 0.25) + 1) / 2;
    const cx = x - 14 + u * 154;
    const cy = 148 + u * 96;
    ctx.strokeStyle = '#2f3a3a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy + 8);
    ctx.stroke();
    ctx.fillStyle = '#f2f2ee';
    ctx.beginPath();
    ctx.roundRect(cx - 9, cy + 8, 18, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#3a6a8a';
    ctx.fillRect(cx - 6, cy + 11, 12, 4);
    for (let i = 0; i < 3; i++) bird(ctx, ((t * 22 + i * 300) % (w + 100)) - 50, 90 + i * 30, Math.sin(t * 6 + i) * 5, '#1f4060');
  } else if (court === 'usa') {
    const flicker = 0.75 + Math.sin(t * 11) * 0.12 + Math.sin(t * 17) * 0.08;
    const s = w * 0.15;
    glow(ctx, s + 15, 166, 26 * flicker, '#ffb02e', 'cc');
    blob(ctx, s + 15, 166, 4, 6, '#fff0b0');
    if (Math.sin(t * 3) > 0) { glow(ctx, w * 0.62, 46, 10, '#ff3030', 'ff'); glow(ctx, w * 0.75, 118, 8, '#ff3030', 'ff'); }
    const plane = ((t * 30) % (w + 200)) - 100;
    blob(ctx, plane, 70, 2, 2, '#ffffff');
    if (Math.sin(t * 6) > 0.4) glow(ctx, plane + 8, 70, 6, '#ff5050', 'ff');
  } else if (court === 'uk') {
    const cx = w * 0.8;
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16 + t * 0.04;
      ctx.fillStyle = '#d6ecf6';
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 128, 222 + Math.sin(a) * 128, 7, 4.5, 0, 0, TAU);
      ctx.fill();
    }
  } else if (court === 'france') {
    stars(ctx, w, 30, t);
    glow(ctx, w * 0.74, 30, 14 + Math.sin(t * 2) * 4, '#fff2c0', 'ee');
  } else if (court === 'egypt') {
    for (let i = 0; i < 4; i++) {
      const x = ((t * 9 + i * 34) % (w + 300)) - 150;
      const base = 352 - Math.sin(x / 170 + 4) * 10;
      const step = t * 3 + i;
      ctx.fillStyle = '#7a4f2a';
      ctx.strokeStyle = '#7a4f2a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (const [leg, phase] of [[-8, 0], [-4, 3], [6, 3], [10, 0]]) { ctx.moveTo(x + leg, base - 14); ctx.lineTo(x + leg + Math.sin(step + phase) * 3, base); }
      ctx.moveTo(x + 12, base - 18);
      ctx.lineTo(x + 18, base - 30);
      ctx.stroke();
      blob(ctx, x, base - 18, 13, 6, '#7a4f2a');
      blob(ctx, x - 1, base - 24, 6, 5, '#7a4f2a');
      blob(ctx, x + 21, base - 30, 5, 3, '#7a4f2a');
    }
  } else if (court === 'china') {
    for (const [x, y, i] of [[0.06, 96, 0], [0.16, 112, 1], [0.84, 112, 2], [0.94, 96, 3]]) {
      ctx.save();
      ctx.translate(w * x, y);
      ctx.rotate(Math.sin(t * 1.2 + i) * 0.1);
      ctx.strokeStyle = '#5a2a1a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.lineTo(0, -14);
      ctx.moveTo(0, 16);
      ctx.lineTo(0, 30);
      ctx.stroke();
      glow(ctx, 0, 0, 30, '#ff5a3a', '55');
      blob(ctx, 0, 0, 13, 15, '#d8282a');
      ctx.fillStyle = '#e6b84a';
      ctx.fillRect(-7, -17, 14, 4);
      ctx.fillRect(-7, 13, 14, 4);
      ctx.restore();
    }
  } else if (court === 'italy') {
    for (let i = 0; i < 5; i++) bird(ctx, ((t * (34 + i * 6) + i * 260) % (w + 100)) - 50, 120 + i * 18 + Math.sin(t + i) * 10, Math.sin(t * 9 + i * 2) * 5, '#3a2e2e');
  } else if (court === 'kenya') {
    for (const [i, s] of [[0, 1], [1, 0.8]]) {
      const x = w * 0.6 + ((t * 7 + i * 90) % (w * 0.5)) ;
      giraffe(ctx, x > w * 1.05 ? x - w * 0.55 : x, 368, s, t * 2.2 + i);
    }
    for (let i = 0; i < 7; i++) {
      const lead = ((t * 26) % (w + 300)) - 150;
      bird(ctx, lead - Math.abs(i - 3) * 16, 110 + (i - 3) * 9 * Math.sign(i - 3) + Math.abs(i - 3) * 9, Math.sin(t * 7 + i) * 4, '#4a2a1a');
    }
  }
}

// Weather in front of the court, kept light so the ball always reads.
export function countryWeather(ctx: Ctx, court: CountryId, { width: w, top, time, still }: Motion) {
  if (still) return;
  const span = 520 - top;
  if (court === 'japan') {
    for (let i = 0; i < 26; i++) {
      const y = top + ((noise(i + 20) * span + time * (26 + noise(i) * 16)) % span);
      const x = (((noise(i + 50) * w + time * 30 + Math.sin(time * 1.3 + i * 2) * 30) % w) + w) % w;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 2 + i);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = i % 3 ? '#f7bfd0' : '#fbe0e8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.6, 2.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  } else if (court === 'uk') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    for (let i = 0; i < 46; i++) {
      const y = top + ((noise(i + 20) * span + time * (420 + noise(i) * 160)) % span);
      const x = (((noise(i + 50) * w - time * 50) % w) + w) % w;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2, y + 13);
    }
    ctx.stroke();
  } else if (court === 'egypt') {
    ctx.fillStyle = '#c99256';
    for (let i = 0; i < 40; i++) {
      const y = 200 + noise(i + 20) * 320;
      const x = ((noise(i + 50) * w + time * (180 + noise(i) * 160)) % w);
      ctx.globalAlpha = 0.25 + noise(i) * 0.2;
      ctx.fillRect(x, y, 6 + noise(i) * 8, 1.4);
    }
  }
  ctx.globalAlpha = 1;
}
