import type { PowerId } from './powers';

// The cast is painted like a line of resin busts: sculpted planes, one warm key
// light, a cool rim, and gear that breaks the silhouette. Everything is drawn in
// head space around the origin (radius ~29) and is shared by the court and menus.
export const CHARACTER_IDS = ['milo', 'ember', 'bodo', 'moss', 'zuri', 'toru', 'tara', 'bolt'] as const;
export type CharacterId = typeof CHARACTER_IDS[number];

export interface Build {
  // Half-widths that sculpt each skull: crown, temples, cheekbones, jaw, chin.
  crown: number;
  temple: number;
  cheek: number;
  jaw: number;
  chin: number;
  chinY: number;
}

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  text: string;
  // Signature power. Looks never change speed, jump or strength.
  power: PowerId;
  // Broad palette used by cards, ghosts and court effects.
  main: string;
  dark: string;
  skin: string;
  cheek: string;
  glow: string;
  metal: string;
  // Fine palette for the painted bust.
  light: string;
  shade: string;
  hair: string;
  hairShade: string;
  accent: string;
  eye: string;
  sclera: string;
  build: Build;
}

export const CHARACTERS: Record<CharacterId, CharacterInfo> = {
  milo: {
    id: 'milo', name: 'Milo', text: 'Ring-forged brawler. The brow plate has a record.', power: 'fire',
    main: '#5f7a52', dark: '#1c2a20', skin: '#c18a5b', cheek: '#a33a2f', glow: '#ffb648', metal: '#98a1a6',
    light: '#f6d0a2', shade: '#5d3624', hair: '#151917', hairShade: '#0a0d0b', accent: '#c8402f',
    eye: '#e2a33f', sclera: '#f2e6cf',
    build: { crown: 25, temple: 27.5, cheek: 28.5, jaw: 21, chin: 12, chinY: 26 },
  },
  ember: {
    id: 'ember', name: 'Ember', text: 'Born in the kiln. Every serve leaves a scorch.', power: 'fire',
    main: '#c65a2f', dark: '#3a1610', skin: '#d4743f', cheek: '#7b2412', glow: '#ffb020', metal: '#4a3a30',
    light: '#ffb276', shade: '#4e1c0c', hair: '#ff7a2a', hairShade: '#8c2a0e', accent: '#ffd166',
    eye: '#ffe9b0', sclera: '#2a120c',
    build: { crown: 24, temple: 26.5, cheek: 27.5, jaw: 20, chin: 11, chinY: 25 },
  },
  bodo: {
    id: 'bodo', name: 'Bodo', text: 'Glacier-jawed enforcer. The net flinches first.', power: 'freeze',
    main: '#d5e6ef', dark: '#33505f', skin: '#a9c9dd', cheek: '#4f8aab', glow: '#8ef0ff', metal: '#9db4c2',
    light: '#f6ffff', shade: '#3d6076', hair: '#e8f6ff', hairShade: '#9fc4d8', accent: '#7fe7ff',
    eye: '#c8fbff', sclera: '#e9f8ff',
    build: { crown: 26, temple: 28, cheek: 28.5, jaw: 23, chin: 14, chinY: 27 },
  },
  moss: {
    id: 'moss', name: 'Moss', text: 'A cairn that learned to head a ball. It kept the grudge.', power: 'giant',
    main: '#7b8477', dark: '#2c332c', skin: '#8b9687', cheek: '#556b41', glow: '#ffbe4d', metal: '#6b7468',
    light: '#cbd4c2', shade: '#2f362e', hair: '#5f7d44', hairShade: '#374a28', accent: '#ffbe4d',
    eye: '#ffc861', sclera: '#2a2f28',
    build: { crown: 27, temple: 29, cheek: 29.5, jaw: 25, chin: 15, chinY: 28 },
  },
  zuri: {
    id: 'zuri', name: 'Zuri', text: 'Night hunter. Two angles, no warning, no mercy.', power: 'curve',
    main: '#4b3363', dark: '#190e24', skin: '#6d4f96', cheek: '#c24587', glow: '#ffd95e', metal: '#9a8fb0',
    light: '#cbabe8', shade: '#241232', hair: '#2a1738', hairShade: '#150b1f', accent: '#e8b64c',
    eye: '#ffd95e', sclera: '#efe4ff',
    build: { crown: 23, temple: 25, cheek: 26, jaw: 18, chin: 10, chinY: 25 },
  },
  toru: {
    id: 'toru', name: 'Toru', text: 'Bronze-clad wall. Your best shot is his warm-up.', power: 'shield',
    main: '#2f6b5c', dark: '#0f2b25', skin: '#4f9b84', cheek: '#8a6a2f', glow: '#ffd166', metal: '#b07a35',
    light: '#a7ddc5', shade: '#0f332a', hair: '#b07a35', hairShade: '#5d3a12', accent: '#e8c078',
    eye: '#ffd77a', sclera: '#dbf2e8',
    build: { crown: 24, temple: 27, cheek: 28, jaw: 22, chin: 13, chinY: 26 },
  },
  tara: {
    id: 'tara', name: 'Tara', text: 'Void jumper. Gravity files a complaint every round.', power: 'gravity',
    main: '#e8ecf2', dark: '#232838', skin: '#c99062', cheek: '#7a4a33', glow: '#59f0ff', metal: '#8d95a8',
    light: '#f6d0a0', shade: '#573421', hair: '#2c2018', hairShade: '#171009', accent: '#59f0ff',
    eye: '#c3fbff', sclera: '#e8f6ff',
    build: { crown: 24, temple: 26, cheek: 26.5, jaw: 19, chin: 11, chinY: 25 },
  },
  bolt: {
    id: 'bolt', name: 'Bolt', text: 'Rogue combat unit. Headbutt protocol: permanently locked.', power: 'freeze',
    main: '#798491', dark: '#1b2129', skin: '#9aa6b3', cheek: '#8f2f2f', glow: '#ff5a3c', metal: '#aab4c0',
    light: '#dde5ec', shade: '#333d48', hair: '#2b333c', hairShade: '#141a20', accent: '#e8b23a',
    eye: '#ff6a4d', sclera: '#10141a',
    build: { crown: 25, temple: 27, cheek: 27.5, jaw: 22, chin: 12, chinY: 26 },
  },
};

export const isCharacterId = (value: unknown): value is CharacterId => CHARACTER_IDS.includes(value as CharacterId);

export type Mood = 'calm' | 'focus' | 'air' | 'happy' | 'sad' | 'shock';
export interface Face {
  mood: Mood;
  lookX: number;
  lookY: number;
  // Iris tracking, independent of the head turn.
  gazeX?: number;
  gazeY?: number;
  blink: boolean;
  time: number;
  // Gameplay-driven expression and secondary motion.
  strain?: number;
  motion?: number;
  charge?: number;
  frozen?: boolean;
}

const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const clamp01 = (value: number) => clamp(value, 0, 1);
const safe = (radius: number) => Math.max(0.05, radius);

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, rotation = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, safe(rx), safe(ry), rotation, 0, TAU);
  ctx.fill();
}

function polyPath(ctx: Ctx, points: number[][]) {
  ctx.beginPath();
  points.forEach(([x, y], index) => { if (index) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.closePath();
}

function shape(ctx: Ctx, points: number[][], fill: string, outline?: string) {
  polyPath(ctx, points);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function line(ctx: Ctx, color: string, width: number, points: number[][]) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach(([x, y], index) => { if (index) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.stroke();
}

function clipped(ctx: Ctx, path: () => void, paint: () => void) {
  ctx.save();
  ctx.beginPath();
  path();
  ctx.clip();
  paint();
  ctx.restore();
}

// Gradients are coordinate-space patterns and follow the transform at paint
// time, so one object can be reused for every frame of a given context.
const gradientCache = new WeakMap<Ctx, Map<string, CanvasGradient>>();
function cachedGradient(ctx: Ctx, key: string, make: () => CanvasGradient) {
  let map = gradientCache.get(ctx);
  if (!map) { map = new Map(); gradientCache.set(ctx, map); }
  const hit = map.get(key);
  if (hit) return hit;
  const made = make();
  if (map.size > 400) map.clear();
  map.set(key, made);
  return made;
}

function lin(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const key = `l|${x0}|${y0}|${x1}|${y1}|${stops.map(([offset, color]) => `${offset}${color}`).join(',')}`;
  return cachedGradient(ctx, key, () => {
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [offset, color] of stops) gradient.addColorStop(clamp01(offset), color);
    return gradient;
  });
}

function rad(ctx: Ctx, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, stops: [number, string][]) {
  const key = `r|${x0}|${y0}|${r0}|${x1}|${y1}|${r1}|${stops.map(([offset, color]) => `${offset}${color}`).join(',')}`;
  return cachedGradient(ctx, key, () => {
    const gradient = ctx.createRadialGradient(x0, y0, safe(r0), x1, y1, safe(r1));
    for (const [offset, color] of stops) gradient.addColorStop(clamp01(offset), color);
    return gradient;
  });
}

// Fine grain gives painted surfaces a little tooth instead of flat vector fill.
function speckle(ctx: Ctx, seed: number, count: number, color: string, size: number, area = { x: -26, y: -26, w: 52, h: 52 }) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const b = Math.sin(seed * 39.3467 + i * 11.135) * 24634.6345;
    const fx = a - Math.floor(a);
    const fy = b - Math.floor(b);
    oval(ctx, area.x + fx * area.w, area.y + fy * area.h, size * (0.55 + fy * 0.8), size * (0.55 + fy * 0.8), color);
  }
}

// --- Skull -----------------------------------------------------------------
function skullPath(ctx: Ctx, b: Build) {
  const { crown, temple, cheek, jaw, chin, chinY } = b;
  ctx.beginPath();
  ctx.moveTo(0, -crown - 3);
  ctx.bezierCurveTo(-crown * 0.62, -crown - 3.5, -temple * 0.96, -crown * 0.72, -temple, -9);
  ctx.bezierCurveTo(-temple * 1.01, -2, -cheek, -3, -cheek, 3);
  ctx.bezierCurveTo(-cheek, 11, -jaw - 2.4, 15, -jaw, chinY - 5.5);
  ctx.bezierCurveTo(-jaw + 3.4, chinY + 0.6, -chin, chinY + 2.2, 0, chinY + 2.2);
  ctx.bezierCurveTo(chin, chinY + 2.2, jaw - 3.4, chinY + 0.6, jaw, chinY - 5.5);
  ctx.bezierCurveTo(jaw + 2.4, 15, cheek, 11, cheek, 3);
  ctx.bezierCurveTo(cheek, -3, temple * 1.01, -2, temple, -9);
  ctx.bezierCurveTo(temple * 0.96, -crown * 0.72, crown * 0.62, -crown - 3.5, 0, -crown - 3);
  ctx.closePath();
}

function clipSkull(ctx: Ctx, info: CharacterInfo, paint: () => void) {
  clipped(ctx, () => skullPath(ctx, info.build), paint);
}

const seeds: Record<CharacterId, number> = { milo: 3, ember: 7, bodo: 11, moss: 17, zuri: 23, toru: 29, tara: 31, bolt: 37 };

// Base skin: one warm key band, one cool shadow side, a grounded AO edge.
function paintSkin(ctx: Ctx, info: CharacterInfo, face: Face, preClipped = false) {
  const b = info.build;
  const strain = clamp01(face.strain ?? 0);
  const paint = () => {
    ctx.fillStyle = info.skin;
    ctx.fillRect(-40, -40, 80, 80);
    // Warm key from the upper-left.
    ctx.fillStyle = lin(ctx, -b.cheek * 0.95, -b.crown, b.cheek * 0.4, b.chinY * 0.55, [
      [0, 'rgba(255,246,218,0.5)'],
      [0.32, 'rgba(255,238,210,0.17)'],
      [0.62, 'rgba(255,238,210,0)'],
      [1, 'rgba(255,238,210,0)'],
    ]);
    ctx.fillRect(-40, -40, 80, 80);
    // Cool core shadow on the far side, deepest at the jaw.
    ctx.fillStyle = lin(ctx, b.cheek * 0.02, -8, b.cheek * 0.95, b.chinY, [
      [0, 'rgba(48,26,58,0)'],
      [0.5, 'rgba(48,26,58,0.16)'],
      [1, 'rgba(40,20,48,0.44)'],
    ]);
    ctx.fillRect(-40, -40, 80, 80);
    // Light wraps around the silhouette edge to seat the head in its gear.
    ctx.fillStyle = rad(ctx, 0, 0, 17, 0, 0, 38, [
      [0, 'rgba(18,7,15,0)'],
      [0.84, 'rgba(18,7,15,0)'],
      [1, 'rgba(18,7,15,0.3)'],
    ]);
    ctx.fillRect(-40, -40, 80, 80);
    // Jaw occlusion.
    ctx.fillStyle = lin(ctx, 0, b.chinY - 11, 0, b.chinY + 2, [
      [0, 'rgba(16,6,12,0)'],
      [1, 'rgba(16,6,12,0.34)'],
    ]);
    ctx.fillRect(-40, b.chinY - 11, 80, 14);
    // Court bounce (subtle, tinted) and strain flush.
    ctx.fillStyle = rad(ctx, 0, b.chinY + 3, 1, 0, b.chinY + 1, 22, [
      [0, `${info.glow}2a`],
      [1, `${info.glow}00`],
    ]);
    ctx.fillRect(-40, -12, 80, 50);
    for (const side of [-1, 1]) {
      ctx.fillStyle = rad(ctx, side * 15, 8, 0.5, side * 15, 8, 10, [
        [0, `${info.cheek}${strain > 0.4 ? '5c' : '38'}`],
        [1, `${info.cheek}00`],
      ]);
      ctx.fillRect(side * 15 - 12, -4, 24, 24);
    }
    // Only a whisper of grain; speckle everywhere reads as noise.
    speckle(ctx, seeds[info.id], 6, 'rgba(24,12,16,0.07)', 0.4);
  };
  if (preClipped) paint(); else clipSkull(ctx, info, paint);
}

// Cheekbones, brow ridge, muzzle and chin planes: carved geometry, not a circle.
function paintPlanes(ctx: Ctx, info: CharacterInfo, face: Face, preClipped = false) {
  const b = info.build;
  const brow = browState(face);
  const paint = () => {
    // Temple falloff.
    ctx.fillStyle = lin(ctx, -b.temple, -14, -b.temple + 12, 3, [[0, 'rgba(26,10,20,0.34)'], [1, 'rgba(26,10,20,0)']]);
    ctx.fillRect(-36, -40, 24, 80);
    // Cheekbone: a soft lit pad above a short crease, not a pasted plane.
    for (const side of [-1, 1]) {
      const cx = side * 15;
      ctx.fillStyle = rad(ctx, cx - side * 1.6, 1.4, 0.4, cx, 2.6, 9.2, [
        [0, 'rgba(255,247,226,0.1)'], [0.6, 'rgba(255,247,226,0.035)'], [1, 'rgba(255,247,226,0)'],
      ]);
      ctx.fillRect(cx - 12, -8, 24, 20);
      line(ctx, 'rgba(30,12,22,0.1)', 1.1, [[side * 19.4, 2.2], [side * 15.6, 6.2], [side * 12.4, 8.4]]);
      ctx.fillStyle = rad(ctx, side * 17, 8.6, 0.4, side * 17, 8.6, 7.4, [
        [0, 'rgba(40,16,30,0.09)'], [1, 'rgba(40,16,30,0)'],
      ]);
      ctx.fillRect(side * 17 - 9, 1, 18, 16);
    }
    // Muzzle: a soft pad around the nose and mouth.
    ctx.fillStyle = rad(ctx, 0, 15.4, 1, 0, 15.4, b.jaw * 0.6, [[0, 'rgba(255,246,224,0.07)'], [1, 'rgba(255,246,224,0)']]);
    ctx.fillRect(-b.jaw, 2, b.jaw * 2, 26);
    // Chin.
    ctx.fillStyle = rad(ctx, -1, b.chinY - 4.4, 0.5, -1, b.chinY - 4.4, 6.4, [[0, 'rgba(255,248,228,0.12)'], [1, 'rgba(255,248,228,0)']]);
    ctx.fillRect(-10, b.chinY - 11, 20, 12);
    // Brow ridge: a solid wedge of skin with a lit crown and a hard shadow below.
    for (const side of [-1, 1]) {
      const outer = side * (b.cheek - 8.5);
      const inner = side * 2.6;
      const outerY = -8.8 + brow.outer;
      const innerY = -5.4 + brow.inner;
      const ridge = [
        [outer + side * 2, outerY - 3.1], [inner - side * 2, innerY - 3.2],
        [inner, innerY + 2.9], [outer, outerY + 3.1],
      ];
      polyPath(ctx, ridge);
      ctx.fillStyle = lin(ctx, outer, outerY - 3, inner, innerY + 3, [
        [0, 'rgba(255,246,224,0.26)'], [0.5, 'rgba(255,240,216,0.06)'], [1, 'rgba(26,10,18,0.3)'],
      ]);
      ctx.fill();
      line(ctx, 'rgba(255,250,234,0.2)', 1, [[outer + side * 2.4, outerY - 2.3], [inner - side * 1, innerY - 2.5]]);
      // Hard occlusion under the shelf.
      const left = Math.min(outer, inner) - 2;
      ctx.fillStyle = lin(ctx, 0, innerY + 1.6, 0, innerY + 6.4, [[0, 'rgba(18,7,13,0.2)'], [1, 'rgba(18,7,13,0)']]);
      ctx.fillRect(left, innerY + 1.4, Math.abs(outer - inner) + 4, 7);
      if (Math.abs(brow.inner) > 1) line(ctx, 'rgba(34,12,18,0.2)', 1, [[side * 1.2, -7.4], [side * 3.6, -2.4]]);
    }
    // Lid shadow under each brow shelf.
    for (const side of [-1, 1]) {
      const x = side * (b.cheek * 0.335);
      ctx.fillStyle = rad(ctx, x, -1.4, 0.4, x, -1.8, 9.6, [[0, 'rgba(16,7,12,0.18)'], [1, 'rgba(16,7,12,0)']]);
      ctx.fillRect(x - 10, -13, 20, 17);
    }
    // Jaw edge.
    ctx.strokeStyle = 'rgba(28,10,18,0.12)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-b.jaw * 0.86, b.chinY - 7);
    ctx.quadraticCurveTo(0, b.chinY + 0.6, b.jaw * 0.86, b.chinY - 7);
    ctx.stroke();
  };
  if (preClipped) paint(); else clipSkull(ctx, info, paint);
}

interface BrowState { outer: number; inner: number }
function browState(face: Face): BrowState {
  const strain = clamp01(face.strain ?? 0);
  switch (face.mood) {
    case 'focus': return { outer: -1.6 - strain * 1.4, inner: 2.4 + strain * 1.6 };
    case 'air': return { outer: -3, inner: 0.4 };
    case 'happy': return { outer: -3.4, inner: 0.8 };
    case 'sad': return { outer: 1.8, inner: -3.2 };
    case 'shock': return { outer: -3.6, inner: -2.6 };
    default: return { outer: -0.8, inner: 1.4 };
  }
}

// --- Eyes ------------------------------------------------------------------
function eyeOpen(face: Face): number {
  if (face.blink) return 0.05;
  const strain = clamp01(face.strain ?? 0);
  const base = face.mood === 'focus' ? 0.7 : face.mood === 'shock' ? 1.15 : face.mood === 'happy' ? 0.9
    : face.mood === 'air' ? 1.02 : face.mood === 'sad' ? 0.68 : 0.86;
  return clamp(base * (1 - strain * 0.4), 0.05, 1.2);
}

function irisStyle(id: CharacterId) {
  return id === 'moss' ? 'stone' : id === 'zuri' ? 'cat' : id === 'ember' ? 'ember'
    : id === 'bodo' ? 'ice' : id === 'bolt' ? 'optic' : id === 'toru' ? 'bronze' : 'hard';
}

function drawEye(ctx: Ctx, info: CharacterInfo, face: Face, side: number, x: number, y: number, rx: number, ry: number) {
  const style = irisStyle(info.id);
  const ink = info.shade;
  const slit = info.id === 'bodo' || info.id === 'zuri';
  const angry = face.mood === 'focus' || (face.strain ?? 0) > 0.3;
  const wide = face.mood === 'shock' || face.mood === 'air';
  const tired = face.mood === 'sad';
  ctx.save();
  ctx.translate(x, y);

  // A hollow socket seats the eye in the skull instead of pasting it on.
  ctx.fillStyle = rad(ctx, 0, 0.6, rx * 0.4, 0, 0.9, rx + 5.4, [
    [0, `${ink}17`], [0.55, `${ink}0d`], [1, `${ink}00`],
  ]);
  ctx.fillRect(-rx - 7, -ry - 8, rx * 2 + 14, ry * 2 + 16);

  ctx.save();
  ctx.scale(side, 1); // +x is the outer corner, -x points at the nose.
  const inner = -rx * 1.04;
  const outer = rx * 1.02;
  const lift = angry ? 0.9 : tired ? -0.8 : wide ? -0.3 : 0.3;
  const innerY = ry * (tired ? 0.32 : 0.14);
  const outerY = -lift;
  const peak = wide ? 1.44 : 1.26;
  const belly = wide ? 1.14 : 0.98;
  const almond = () => {
    ctx.beginPath();
    ctx.moveTo(inner, innerY);
    ctx.bezierCurveTo(inner * 0.52, -ry * peak, rx * 0.46, -ry * (peak - 0.06), outer, outerY);
    ctx.bezierCurveTo(rx * 0.5, ry * belly, inner * 0.5, ry * (belly - 0.06), inner, innerY);
    ctx.closePath();
  };
  almond();
  ctx.clip();

  if (style === 'ember' || style === 'stone' || style === 'optic') {
    ctx.fillStyle = style === 'stone' ? '#151713' : '#1d0b06';
    ctx.fillRect(-rx - 2, -ry - 3, rx * 2 + 4, ry * 2 + 6);
  } else {
    ctx.fillStyle = rad(ctx, -rx * 0.34, -ry * 0.5, 0.3, 0, 0, rx * 1.55, [
      [0, '#f4ead6'], [0.5, info.sclera], [1, style === 'cat' ? '#bda079' : '#9c8261'],
    ]);
    ctx.fillRect(-rx - 2, -ry - 3, rx * 2 + 4, ry * 2 + 6);
  }

  // Gaze rides the whole ball, so the eye reads as tracking.
  const ix = clamp(face.gazeX ?? face.lookX * 0.62, -rx * 0.44, rx * 0.44);
  const iy = clamp(face.gazeY ?? face.lookY * 0.55, -ry * 0.34, ry * 0.34);
  const irisR = Math.min(rx * 0.78, Math.max(2, ry * 1.26));
  const irisY = irisR * (slit ? 1.06 : 1);

  if (style === 'stone') {
    // Moss: two embers burning in a dark socket.
    ctx.fillStyle = rad(ctx, ix, iy, 0.2, ix, iy, 5.4, [[0, '#fff3cc'], [0.32, info.glow], [1, `${info.glow}00`]]);
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    oval(ctx, ix, iy, 1.3, 1.4, '#fffaea');
    oval(ctx, ix - 0.3, iy - 0.4, 0.6, 0.6, '#ffffff');
  } else {
    // Sclera depth: cool at the corners, a warm kick from below.
    ctx.fillStyle = lin(ctx, 0, -ry * 1.1, 0, ry * 1.1, [
      [0, 'rgba(34,16,10,0.18)'], [0.4, 'rgba(34,16,10,0)'], [1, 'rgba(124,72,42,0.13)'],
    ]);
    ctx.fillRect(-rx, -ry - 2, rx * 2, ry * 2 + 4);
    ctx.fillStyle = rad(ctx, ix, iy, 0.3, ix, iy, irisR * 2.7, [
      [0, `${info.glow}5c`], [0.55, `${info.glow}22`], [1, `${info.glow}00`],
    ]);
    ctx.fillRect(-rx - 2, -ry - 3, rx * 2 + 4, ry * 2 + 6);
    // Iris body: hot core, lit mid, dark limbal ring.
    ctx.fillStyle = rad(ctx, ix - irisR * 0.3, iy - irisR * 0.32, 0.3, ix, iy, irisR, [
      [0, style === 'ember' ? '#ffe9b0' : info.eye],
      [0.5, info.eye],
      [0.84, `${info.glow}dd`],
      [1, 'rgba(12,7,5,0.82)'],
    ]);
    ctx.beginPath(); ctx.ellipse(ix, iy, safe(irisR), safe(irisY), 0, 0, TAU); ctx.fill();
    // Fibres: texture, not spokes.
    ctx.strokeStyle = 'rgba(14,7,5,0.2)';
    ctx.lineWidth = 0.34;
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * TAU + 0.4;
      ctx.beginPath();
      ctx.moveTo(ix + Math.cos(angle) * irisR * 0.42, iy + Math.sin(angle) * irisY * 0.42);
      ctx.lineTo(ix + Math.cos(angle) * irisR * 0.86, iy + Math.sin(angle) * irisY * 0.86);
      ctx.stroke();
    }
    if (slit) {
      ctx.fillStyle = style === 'ember' ? '#380c04' : '#080706';
      ctx.beginPath(); ctx.ellipse(ix, iy, Math.max(0.4, irisR * 0.2), Math.max(0.7, irisY * 0.8), 0, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = style === 'ember' ? '#2b0a03' : '#0a0806';
      ctx.beginPath(); ctx.ellipse(ix, iy, irisR * 0.4, irisY * 0.42, 0, 0, TAU); ctx.fill();
    }
    // Catchlights: a round key and a pin of bounce.
    oval(ctx, ix - irisR * 0.32, iy - irisR * 0.38, irisR * 0.24, irisR * 0.24, 'rgba(255,253,240,0.96)');
    oval(ctx, ix + irisR * 0.34, iy + irisR * 0.32, irisR * 0.1, irisR * 0.1, `${info.glow}cc`);
  }

  // The lid drops a cast shadow across the top of the visible ball.
  ctx.fillStyle = lin(ctx, 0, -ry * 1.3, 0, ry * 0.3, [
    [0, 'rgba(22,10,8,0.5)'], [0.5, 'rgba(22,10,8,0.15)'], [1, 'rgba(22,10,8,0)'],
  ]);
  ctx.fillRect(-rx - 2, -ry - 3, rx * 2 + 4, ry * 2 + 6);
  ctx.restore();

  // Lash line: tapered, heavy on the outer third, pointed at both corners.
  ctx.save();
  ctx.scale(side, 1);
  const lashW = angry ? 1.9 : 1.35;
  const lash = (w: number) => {
    ctx.beginPath();
    ctx.moveTo(inner, innerY);
    ctx.bezierCurveTo(inner * 0.52, -ry * peak, rx * 0.46, -ry * (peak - 0.06), outer, outerY);
    ctx.lineTo(outer + 0.5, outerY - w * 0.35);
    ctx.bezierCurveTo(rx * 0.46, -ry * (peak - 0.06) - w, inner * 0.52, -ry * peak - w * 0.6, inner + 0.3, innerY - 0.1);
    ctx.closePath();
  };
  lash(lashW + 0.9);
  ctx.fillStyle = `${ink}55`;
  ctx.fill();
  lash(lashW);
  ctx.fillStyle = ink;
  ctx.fill();
  // Crease above the lid: the eye sits in skin, not on it.
  ctx.strokeStyle = `${ink}36`;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(inner * 0.92, innerY - 0.6);
  ctx.bezierCurveTo(inner * 0.5, -ry * peak - 2.1, rx * 0.5, -ry * (peak - 0.06) - 1.9, outer * 0.94, outerY - 1.5);
  ctx.stroke();
  // Outer flicks for the hunters.
  if (info.id === 'zuri' || info.id === 'bodo') {
    for (let i = 0; i < 2; i += 1) {
      line(ctx, ink, 1.1, [[outer - 1.1, outerY - 0.4 - i * 0.9], [outer + 2.1, outerY - 2 - i * 1.2]]);
    }
  }
  ctx.restore();

  // Lower lid: a lit ridge, a warm crease under it, a small tear duct.
  ctx.strokeStyle = 'rgba(255,244,226,0.32)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.9, ry * 0.38);
  ctx.bezierCurveTo(-rx * 0.4, ry * 1.05, rx * 0.5, ry * 1.02, rx * 0.94, -0.3);
  ctx.stroke();
  ctx.strokeStyle = `${ink}2e`;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.55, ry * 1.24);
  ctx.quadraticCurveTo(0, ry * 1.5, rx * 0.5, ry * 1.12);
  ctx.stroke();
  oval(ctx, -side * rx * 0.92, ry * 0.34, 0.7, 0.62, `${info.cheek}88`);
  ctx.restore();
}



function drawBrowHair(ctx: Ctx, info: CharacterInfo, face: Face) {
  const id = info.id;
  if (id === 'moss' || id === 'tara' || id === 'bolt') return;
  const brow = browState(face);
  const rx = id === 'zuri' ? 5.2 : 5.4;
  const spacing = clamp(info.build.cheek * 0.35, 8.6, 10.4);
  const color = id === 'bodo' ? info.hair : id === 'milo' ? '#191a15' : info.hairShade;
  const bushy = id === 'milo' ? 1 : id === 'bodo' ? 1.15 : id === 'zuri' ? 0.76 : 0.92;
  for (const side of [-1, 1]) {
    const outer = side * (spacing + rx + 2.4);
    const inner = side * 3.4;
    const drop = id === 'milo' ? 1.1 : 0;
    const outerY = -9.4 + brow.outer + drop;
    const innerY = -6.3 + brow.inner + drop;
    const archX = side * (spacing + rx * 0.3);
    const archY = (outerY + innerY) / 2 - (id === 'milo' ? 1.1 : 1.6);
    const thick = 2.3 * bushy;
    // Soft bed so the brow grows out of the brow bone.
    const bed = [
      [outer, outerY - thick * 0.9], [archX, archY - thick * 1.05], [inner, innerY - thick * 0.75],
      [inner, innerY + thick * 0.8], [archX, archY + thick * 1.1], [outer + side * 0.5, outerY + thick * 0.95],
    ];
    polyPath(ctx, bed);
    ctx.fillStyle = `${color}26`;
    ctx.fill();
    // Core: a tapered wedge that points toward the nose.
    const core = [
      [outer, outerY - thick * 0.6], [archX, archY - thick * 0.72], [inner, innerY - thick * 0.2],
      [inner + side * 0.6, innerY + thick * 0.34], [archX, archY + thick * 0.7], [outer + side * 0.6, outerY + thick * 0.7],
    ];
    polyPath(ctx, core);
    ctx.fillStyle = color;
    ctx.fill();
    // Hair direction, a cool under-edge, a lit top edge.
    for (let i = 0; i < 3; i += 1) {
      const t = 0.24 + i * 0.25;
      const x0 = outer + (inner - outer) * t;
      const y0 = outerY + (innerY - outerY) * t - thick * 0.28;
      line(ctx, `${info.hairShade}aa`, 0.55, [[x0, y0], [x0 + side * 1.6, y0 - thick * 0.5]]);
    }
    line(ctx, 'rgba(255,250,236,0.2)', 0.7, [[archX, archY - thick * 0.78], [inner, innerY - thick * 0.2]]);
    if (id === 'zuri') line(ctx, info.accent, 0.7, [[outer, outerY - thick * 0.8], [archX, archY - thick * 0.88]]);
    if (id === 'ember') line(ctx, `${info.glow}88`, 0.7, [[outer, outerY + thick * 0.88], [inner, innerY + thick * 0.55]]);
  }
}



function drawEyes(ctx: Ctx, info: CharacterInfo, face: Face) {
  const open = eyeOpen(face);
  const spacing = clamp(info.build.cheek * 0.35, 8.6, 10.4);
  const rx = info.id === 'moss' ? 4.9 : info.id === 'zuri' ? 5.4 : 5.6;
  const ry = Math.max(0.32, 4.5 * open);
  const turn = clamp(face.lookX / 2.4, -1, 1);
  for (const side of [-1, 1]) {
    const far = side * turn < 0;
    const compress = 1 - (far ? 0.16 : 0) * Math.abs(turn);
    const tuck = far ? -turn * 1.5 : -turn * 0.5;
    const squint = info.id === 'milo' && side === 1 ? 0.86 : 1;
    drawEye(ctx, info, face, side, side * spacing + tuck, -0.8, rx * compress, ry * squint);
  }
  drawBrowHair(ctx, info, face);
}



// --- Nose ------------------------------------------------------------------
function drawNose(ctx: Ctx, info: CharacterInfo) {
  const id = info.id;
  if (id === 'bolt') {
    // Vent slits in the faceplate.
    oval(ctx, 0, 8.2, 4, 2.6, '#2c353e');
    for (const side of [-1, 1]) {
      line(ctx, '#121820', 3.4, [[side * 1.3, 6.8], [side * 3.1, 9.4]]);
      line(ctx, 'rgba(255,255,255,0.12)', 0.6, [[side * 1.1, 6.4], [side * 0.4, 7.4]]);
    }
    return;
  }
  if (id === 'tara') {
    // A soft nose behind the visor, read only as shading.
    ctx.fillStyle = lin(ctx, -2.4, -1, 3, 10, [[0, 'rgba(30,14,12,0.2)'], [1, 'rgba(30,14,12,0)']]);
    ctx.fillRect(-2.8, -2, 6.4, 12);
    ctx.fillStyle = rad(ctx, -0.2, 8.2, 0.3, 0.4, 9.2, 4.4, [[0, 'rgba(255,232,204,0.16)'], [1, 'rgba(255,232,204,0)']]);
    ctx.fillRect(-4.4, 4.6, 9.6, 9);
    oval(ctx, -1.9, 9.9, 0.95, 0.6, 'rgba(40,16,12,0.36)');
    oval(ctx, 1.9, 9.9, 0.95, 0.6, 'rgba(40,16,12,0.36)');
    return;
  }
  const broad = id === 'moss' ? 2.1 : id === 'bodo' ? 1.3 : id === 'milo' ? 0.8 : id === 'ember' ? 0.9 : 0.3;
  const tipY = 9.2;
  const tipX = id === 'milo' ? 1.1 : id === 'moss' ? 0.4 : 0.2;
  const wing = 2.5 + broad * 0.8;
  const bridgeTop = -3.8;
  const bridgeW = 2.1 + broad * 0.34;

  // The bridge is a rounded form: key light left, core shadow right.
  // Bridge: nothing but soft light and a core shadow rolling off its right.
  ctx.fillStyle = rad(ctx, 0, -0.6, 0.4, 0, 2.6, bridgeW * 2.6, [
    [0, 'rgba(255,247,228,0.16)'], [0.52, 'rgba(255,247,228,0.05)'], [1, 'rgba(255,247,228,0)'],
  ]);
  ctx.fillRect(-bridgeW * 2.8, bridgeTop - 3, bridgeW * 5.6, tipY - bridgeTop + 4);
  ctx.fillStyle = rad(ctx, bridgeW * 1.1, 3.6, 0.3, bridgeW * 1.1, 3.6, bridgeW * 2.3, [
    [0, 'rgba(44,18,16,0.12)'], [1, 'rgba(44,18,16,0)'],
  ]);
  ctx.fillRect(-1, bridgeTop - 3, bridgeW * 3.8, tipY - bridgeTop + 4);
  ctx.fillStyle = rad(ctx, -bridgeW * 1.15, 3.2, 0.3, -bridgeW * 1.15, 3.2, bridgeW * 1.9, [
    [0, 'rgba(44,18,16,0.05)'], [1, 'rgba(44,18,16,0)'],
  ]);
  ctx.fillRect(-bridgeW * 3.4, bridgeTop - 3, bridgeW * 3.2, tipY - bridgeTop + 4);

  // Alar wings wrap the tip.
  for (const side of [-1, 1]) {
    const wingPath = [
      [tipX + side * wing * 0.42, tipY - 2.6], [tipX + side * wing, tipY - 1.1],
      [tipX + side * wing * 0.94, tipY + 1.5], [tipX + side * wing * 0.34, tipY + 1.9],
    ];
    polyPath(ctx, wingPath);
    ctx.fillStyle = id === 'moss' ? info.skin : `${info.skin}ee`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,14,12,0.14)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
    line(ctx, 'rgba(255,248,232,0.22)', 0.6, [[tipX + side * wing * 0.55, tipY - 2.1], [tipX + side * wing * 0.88, tipY - 0.5]]);
  }
  // Tip ball: lit crown, shadowed underside.
  ctx.fillStyle = rad(ctx, tipX - wing * 0.3, tipY - 1.8, 0.3, tipX, tipY - 1, wing * 1.15, [
    [0, 'rgba(255,250,236,0.32)'], [0.55, 'rgba(255,250,236,0.05)'], [1, 'rgba(255,250,236,0)'],
  ]);
  ctx.fillRect(tipX - wing - 2, tipY - 4.4, wing * 2 + 4, 8);
  ctx.fillStyle = rad(ctx, tipX, tipY + 2.2, 0.2, tipX, tipY + 1.4, wing * 1.2, [
    [0, 'rgba(30,12,10,0.16)'], [1, 'rgba(30,12,10,0)'],
  ]);
  ctx.fillRect(tipX - wing - 2, tipY - 1, wing * 2 + 4, 6);

  // Nostrils: small angled commas with a soft inner shadow.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(tipX + side * wing * 0.56, tipY + 1.4);
    ctx.rotate(side * 0.34);
    oval(ctx, 0, 0, 1.05, 0.62, 'rgba(30,11,10,0.55)');
    oval(ctx, 0, 0.16, 0.62, 0.26, 'rgba(96,44,34,0.45)');
    ctx.restore();
  }
  // The shadow the nose drops toward the lip.
  ctx.fillStyle = lin(ctx, 0, tipY + 2.6, 0, tipY + 6.2, [[0, 'rgba(30,12,12,0.14)'], [1, 'rgba(30,12,12,0)']]);
  ctx.fillRect(tipX - wing * 1.1, tipY + 2.4, wing * 2.2, 4.4);

  if (id === 'milo') {
    // Broken bridge.
    line(ctx, 'rgba(66,26,20,0.5)', 1.2, [[-0.7, 1.2], [1.7, 3.4]]);
    line(ctx, 'rgba(255,248,232,0.3)', 0.7, [[-1, 0.6], [0.6, 2.2]]);
    oval(ctx, tipX + 2.6, tipY + 1.9, 1.1, 0.7, 'rgba(120,50,40,0.22)');
  }
  if (id === 'ember') {
    line(ctx, `${info.glow}aa`, 0.8, [[tipX - 1.6, 5.4], [tipX - 0.4, 7.2]]);
  }
  if (id === 'moss') {
    // A chipped stone nose.
    line(ctx, '#3c463c', 1, [[tipX - 3.4, 5.6], [tipX - 1.6, 7]]);
    oval(ctx, tipX + 2.2, 6.4, 1.1, 0.8, '#4a544a');
  }
  if (id === 'zuri') {
    // A feline bridge line down to the lip.
    line(ctx, 'rgba(30,12,30,0.22)', 0.8, [[0.2, 11], [0.2, 14]]);
  }
}



// --- Mouth -----------------------------------------------------------------
function drawMouth(ctx: Ctx, info: CharacterInfo, face: Face) {
  const id = info.id;
  const style = id === 'bolt' ? 'grille' : id === 'moss' ? 'stone' : id === 'bodo' ? 'tusk'
    : id === 'zuri' ? 'cat' : id === 'toru' ? 'beak' : id === 'ember' ? 'ember' : 'plain';
  const mood = face.mood;
  const strain = clamp01(face.strain ?? 0);
  const w = clamp(info.build.jaw * 0.41, 6.2, 9.8);
  const cy = id === 'bodo' ? 18.4 : 17.6;
  const moodOpen = mood === 'happy' ? 4.6 : mood === 'air' ? 3.8 : mood === 'shock' ? 3.2 : 0;
  const openH = Math.max(moodOpen, strain * 3.4);
  const widthScale = mood === 'happy' ? 1.1 : mood === 'shock' ? 0.8 : mood === 'sad' ? 0.92 : 1;
  const mw = w * widthScale;
  const cornerY = mood === 'sad' ? 1.2 : mood === 'happy' ? -1.3 : mood === 'focus' ? 0.8 : 0.3;
  const topLip = cy - 1.9;
  const bottomLip = cy + (openH > 0.2 ? 3.6 + openH * 0.92 : 2.9);
  const openMouth = openH > 0.28;

  // The shadow the lower lip throws on the chin.
  oval(ctx, 0, cy + 8.8, mw * 1.05, 2.3, 'rgba(24,10,14,0.09)');

  // Lips: a soft ring, darker along the seam, lit on the lower crest.
  const outer = [
    [-mw, cy + cornerY], [-mw * 0.56, topLip - 0.6], [-mw * 0.18, topLip - 1.15], [0, topLip - 0.4],
    [mw * 0.18, topLip - 1.15], [mw * 0.56, topLip - 0.6], [mw, cy + cornerY],
    [mw * 0.6, bottomLip - 0.7], [0, bottomLip], [-mw * 0.6, bottomLip - 0.6],
  ];
  polyPath(ctx, outer);
  ctx.fillStyle = lin(ctx, 0, topLip - 0.8, 0, bottomLip, [
    [0, `${info.skin}`], [0.22, `${info.shade}80`], [0.46, `${info.shade}4d`],
    [0.68, info.skin], [1, `${info.light}d0`],
  ]);
  ctx.fill();
  for (const side of [-1, 1]) {
    oval(ctx, side * mw * 0.95, cy + cornerY + 0.5, 1, 0.7, 'rgba(28,10,14,0.14)');
  }

  if (openMouth) {
    // Mouth interior.
    const cavity = [
      [-mw * 0.8, cy - 0.4], [mw * 0.8, cy - 0.9],
      [mw * 0.6, cy + 1.5 + openH * 0.62], [0, cy + 2.5 + openH * 1.05], [-mw * 0.6, cy + 1.4 + openH * 0.6],
    ];
    polyPath(ctx, cavity);
    ctx.fillStyle = style === 'grille' ? '#150b0b' : '#2c0a0c';
    ctx.fill();
    clipped(ctx, () => polyPath(ctx, cavity), () => {
      ctx.fillStyle = lin(ctx, 0, cy - 2, 0, cy + 7 + openH, [
        [0, 'rgba(0,0,0,0.5)'], [0.5, 'rgba(0,0,0,0)'],
        [1, style === 'ember' ? `${info.glow}88` : 'rgba(255,206,170,0.16)'],
      ]);
      ctx.fillRect(-mw - 2, cy - 3, mw * 2 + 4, 12 + openH);
      if (openH > 0.5 && style !== 'grille') {
        oval(ctx, 0, cy + 2.2 + openH * 0.72, mw * 0.34, 1.5 + openH * 0.12, '#7c2b2c');
        oval(ctx, 0, cy + 2 + openH * 0.72, mw * 0.24, 0.8 + openH * 0.06, '#a54a46');
      }
      if (openH > 0.15) {
        const count = style === 'stone' || style === 'tusk' ? 4 : 4;
        const left = -mw * 0.62;
        const step = (mw * 1.24) / count;
        for (let i = 0; i < count; i += 1) {
          const x = left + step * i;
          const h = (style === 'ember' ? 2.9 : style === 'stone' ? 2.2 : 2.3) + (i % 2) * 0.35;
          if (style === 'stone') {
            polyPath(ctx, [[x + 0.6, cy - 0.7], [x + step - 0.6, cy - 0.9], [x + step - 0.8, cy - 0.9 + h], [x + 0.8, cy - 0.8 + h]]);
          } else {
            polyPath(ctx, [[x + 0.6, cy - 0.7], [x + step - 0.6, cy - 0.9], [x + step / 2, cy - 0.5 + h]]);
          }
          ctx.fillStyle = style === 'stone' ? '#c8c2ac' : '#f2e7d0';
          ctx.fill();
          line(ctx, 'rgba(70,34,26,0.26)', 0.4, [[x + 0.9, cy - 0.5], [x + step / 2, cy - 0.5 + h]]);
        }
        // A darker gum line.
        line(ctx, 'rgba(90,30,34,0.45)', 0.9, [[-mw * 0.62, cy - 0.2], [mw * 0.62, cy - 0.6]]);
        // Lower row for a full roar.
        if (openH > 2.2) {
          for (let i = 0; i < 5; i += 1) {
            const x = -mw * 0.5 + i * (mw * 0.25);
            polyPath(ctx, [[x + 0.5, cy + 1.6 + openH], [x + mw * 0.2, cy + 1.5 + openH], [x + mw * 0.1, cy + 1.2 + openH - 2]]);
            ctx.fillStyle = '#e6d8bd';
            ctx.fill();
          }
        }
      }
      // Fangs at the corners.
      const fangSize = style === 'ember' ? 4.4 : style === 'cat' ? 3.4 : 0;
      if (fangSize > 0 && openH > 0.4) {
        for (const side of [-1, 1]) {
          polyPath(ctx, [[side * mw * 0.62, cy - 0.8], [side * mw * 0.42, cy - 0.9], [side * mw * 0.52, cy - 0.6 + fangSize]]);
          ctx.fillStyle = '#f6ecd6';
          ctx.fill();
          ctx.strokeStyle = 'rgba(80,40,30,0.3)';
          ctx.lineWidth = 0.4;
          ctx.stroke();
        }
      }
    });
    // Seam where the lips meet the opening.
    ctx.strokeStyle = `${info.shade}cc`;
    ctx.lineWidth = 1;
    polyPath(ctx, cavity);
    ctx.stroke();
  } else {
    // Closed: one seam, with a soft bead of light on the lower lip.
    ctx.strokeStyle = `${info.shade}e0`;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-mw * 0.94, cy + cornerY + 0.4);
    ctx.quadraticCurveTo(-mw * 0.3, cy + cornerY * 0.4 + 0.5, -mw * 0.1, cy - 0.1);
    ctx.quadraticCurveTo(0, cy + 0.5, mw * 0.1, cy - 0.1);
    ctx.quadraticCurveTo(mw * 0.3, cy + cornerY * 0.4 + 0.5, mw * 0.94, cy + cornerY + 0.4);
    ctx.stroke();
    ctx.fillStyle = rad(ctx, -mw * 0.12, bottomLip - 0.9, 0.2, -mw * 0.05, bottomLip - 0.9, mw * 0.5, [[0, 'rgba(255,250,236,0.22)'], [1, 'rgba(255,250,236,0)']]);
    ctx.fillRect(-mw, bottomLip - 2.6, mw * 2, 3.8);
  }

  // Short nasolabial creases, not whiskers.
  for (const side of [-1, 1]) {
    line(ctx, 'rgba(30,12,16,0.1)', 0.9, [[side * (mw + 1.2), cy - 1.4], [side * (mw + 2.6), cy + 2]]);
  }

  // Signature hardware.
  if (style === 'tusk') {
    for (const side of [-1, 1]) {
      const tusk = [[side * 10.4, 23.6], [side * 6.2, 24], [side * 6.8, 12], [side * 9.2, 15.4]];
      ctx.save(); ctx.translate(0.7, 0.9);
      polyPath(ctx, tusk); ctx.fillStyle = 'rgba(12,24,32,0.3)'; ctx.fill();
      ctx.restore();
      polyPath(ctx, tusk);
      ctx.fillStyle = lin(ctx, side * 5, 12, side * 10, 24, [[0, '#fff9ea'], [0.55, '#e9dec8'], [1, '#b7c4cd']]);
      ctx.fill();
      ctx.strokeStyle = '#8fabbc'; ctx.lineWidth = 1.1; ctx.stroke();
      line(ctx, 'rgba(255,255,255,0.6)', 0.8, [[side * 7.6, 13.6], [side * 7.1, 22]]);
    }
  }
  if (style === 'stone') {
    // A chipped stone jaw around the mouth.
    line(ctx, '#3b453b', 0.9, [[-mw - 0.8, cy + 1.4], [-mw + 2.6, cy + 4.2]]);
    line(ctx, '#3b453b', 0.8, [[mw * 0.4, bottomLip + 1.6], [mw * 0.8, bottomLip + 3.4]]);
    line(ctx, 'rgba(58,68,58,0.5)', 0.8, [[mw * 0.24, bottomLip + 0.8], [mw * 0.52, bottomLip + 2.6]]);
  }
  if (style === 'ember') {
    line(ctx, `${info.glow}cc`, 0.9, [[2, topLip - 0.4], [4.4, cy + 2], [2.4, bottomLip + 0.4]]);
    oval(ctx, 3.4, cy + 1.4, 1, 0.9, '#ffe6a0');
  }
  if (style === 'cat') {
    line(ctx, info.accent, 0.9, [[0, bottomLip + 1.6], [0, bottomLip + 4.4]]);
    for (const side of [-1, 1]) {
      line(ctx, 'rgba(26,10,30,0.4)', 0.8, [[side * (mw + 2), cy - 1], [side * (mw + 2.6), cy + 1]]);
    }
  }
  if (style === 'beak') {
    // Turtle beak: hooked upper mandible over a lit lower one, seam between.
    const bw = mw * 0.82;
    const upper = [
      [-bw, cy - 4.4], [-bw * 0.5, cy - 6.2], [0, cy - 6.8], [bw * 0.5, cy - 6.2], [bw, cy - 4.4],
      [bw * 0.66, cy + 0.4], [0, cy + 1.4], [-bw * 0.66, cy + 0.4],
    ];
    polyPath(ctx, upper);
    ctx.fillStyle = lin(ctx, 0, cy - 6.8, 0, cy + 1.4, [
      [0, info.light], [0.5, info.skin], [1, `${info.shade}cc`],
    ]);
    ctx.fill();
    line(ctx, 'rgba(255,250,232,0.4)', 0.9, [[-bw * 0.72, cy - 4.6], [0, cy - 6], [bw * 0.72, cy - 4.6]]);
    // Lower mandible.
    polyPath(ctx, [[-bw * 0.64, cy + 0.9], [bw * 0.64, cy + 0.9], [bw * 0.42, cy + 3.4], [0, cy + 4], [-bw * 0.42, cy + 3.4]]);
    ctx.fillStyle = lin(ctx, 0, cy + 0.9, 0, cy + 4, [[0, info.skin], [1, `${info.shade}dd`]]);
    ctx.fill();
    // The seam, plus the shadow the hook drops into it.
    ctx.strokeStyle = `${info.shade}cc`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.72, cy + 0.7);
    ctx.quadraticCurveTo(0, cy + 1.8, bw * 0.72, cy + 0.7);
    ctx.stroke();
    line(ctx, 'rgba(255,250,232,0.26)', 0.7, [[-bw * 0.34, cy + 2.4], [0, cy + 3.1], [bw * 0.34, cy + 2.4]]);
    // Nostril pits.
    for (const side of [-1, 1]) oval(ctx, side * 1.6, cy - 4.6, 0.6, 0.4, `${info.shade}aa`);
  }
  if (style === 'grille') {
    const plate = [[-mw - 1.4, 12.6], [mw + 1.4, 12.2], [mw + 0.4, 23.2], [0, 25.6], [-mw - 0.4, 23.2]];
    polyPath(ctx, plate);
    ctx.fillStyle = lin(ctx, -mw, 12, mw * 0.7, 24, [[0, '#bcc5ce'], [0.5, info.metal], [1, '#4b5560']]);
    ctx.fill();
    ctx.strokeStyle = '#2a3138'; ctx.lineWidth = 1.5; ctx.stroke();
    line(ctx, 'rgba(255,255,255,0.4)', 0.8, [[-mw + 1, 13.6], [0, 12.8], [mw - 1, 13.6]]);
    ctx.fillStyle = '#170d0c';
    ctx.beginPath(); ctx.roundRect(-mw * 0.7, 14.6, mw * 1.4, 6.6, 2); ctx.fill();
    for (let i = 0; i < 5; i += 1) {
      const x = -mw * 0.62 + i * (mw * 0.31);
      line(ctx, i % 2 ? '#8e99a4' : '#c8d0d8', 1.6, [[x, 14.8], [x, 21]]);
    }
    line(ctx, `${info.glow}99`, 1.1, [[-mw * 0.58, 16.2], [mw * 0.58, 15.8]]);
    for (const [x, y] of [[-mw - 0.4, 21.4], [mw + 0.4, 21]]) {
      oval(ctx, x, y, 0.9, 0.9, '#5b6672');
      oval(ctx, x - 0.3, y - 0.3, 0.4, 0.4, 'rgba(255,255,255,0.5)');
    }
    // Chin plating under the grille.
    oval(ctx, 0, 24.2, 4, 1.7, '#8d98a3');
    oval(ctx, 0, 23.9, 2.9, 1.1, '#c3ccd4');
  }
  if (style === 'plain' && id === 'milo') {
    if (openH > 0.35) {
      polyPath(ctx, [[2.6, cy + 0.2], [4.2, cy + 0.1], [3.5, cy + 2.4]]);
      ctx.fillStyle = '#ffd977'; ctx.fill();
      ctx.strokeStyle = '#8a6320'; ctx.lineWidth = 0.4; ctx.stroke();
    }
    line(ctx, 'rgba(44,18,16,0.5)', 0.8, [[-1.2, bottomLip - 0.4], [-0.4, bottomLip + 1.6]]);
  }
}

// --- Skin marks ------------------------------------------------------------
function drawMarks(ctx: Ctx, info: CharacterInfo) {
  const id = info.id;
  clipSkull(ctx, info, () => {
    if (id === 'milo') {
      // Eye black, like a ring walk-in, plus red stripes on the cheeks.
      ctx.globalAlpha = 0.62;
      shape(ctx, [[-25, -7.4], [-8, -9.6], [-8.4, -1.4], [-25, 1.8]], '#1d1a16');
      shape(ctx, [[8, -9.6], [25, -7.4], [25, 1.8], [8.4, -1.4]], '#1d1a16');
      ctx.globalAlpha = 1;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i += 1) {
          const y = 6.6 + i * 4.2;
          shape(ctx, [[side * 24, y], [side * 13.6, y + 0.8], [side * 14, y + 2.6], [side * 24, y + 1.8]], `${info.cheek}dd`);
        }
      }
      ctx.fillStyle = 'rgba(22,14,12,0.15)';
      ctx.beginPath(); ctx.ellipse(0, 22, 11.6, 5, 0, 0, TAU); ctx.fill();
      // Stitched scar across the temple, clear of the eye.
      line(ctx, '#e9cdb0', 1.1, [[19.6, -8.4], [23.6, -2.6]]);
      for (let i = 0; i < 3; i += 1) line(ctx, '#e9cdb0', 0.7, [[20.4 + i * 1.2, -6.9 + i * 1.5], [21.8 + i * 1.2, -7.5 + i * 1.5]]);
    }
    if (id === 'ember') {
      // Soot crown with a torn edge.
      ctx.fillStyle = lin(ctx, 0, -30, 0, -4, [[0, 'rgba(18,8,6,0.92)'], [0.55, 'rgba(30,12,8,0.55)'], [1, 'rgba(30,12,8,0)']]);
      ctx.beginPath();
      ctx.moveTo(-30, -30); ctx.lineTo(30, -30); ctx.lineTo(30, -12);
      ctx.lineTo(22, -15); ctx.lineTo(15, -9); ctx.lineTo(6, -14); ctx.lineTo(-3, -8); ctx.lineTo(-12, -14); ctx.lineTo(-20, -9); ctx.lineTo(-30, -13);
      ctx.closePath(); ctx.fill();
      // Magma cracks at the temple and cheek.
      for (const [pts, hot] of [
        [[[20.6, -14], [23.2, -9.4], [21.6, -5.6]], [21.8, -9.4]],
        [[[-21, 2.6], [-18, 7], [-19.4, 11.4]], [-19, 7]],
      ] as [number[][], number[]][]) {
        line(ctx, `${info.glow}55`, 3, pts);
        line(ctx, '#ffd27a', 1, pts);
        oval(ctx, hot[0], hot[1], 1.3, 1.3, 'rgba(255,242,190,0.85)');
      }
      line(ctx, 'rgba(255,210,140,0.4)', 0.8, [[16.4, -3], [19.6, 2]]);
    }
    if (id === 'bodo') {
      // A frostbite mask around the eyes lifts the pale face off the ruff.
      for (const side of [-1, 1]) {
        ctx.fillStyle = lin(ctx, side * 22, -6, side * 6, 6, [[0, 'rgba(38,74,94,0.3)'], [1, 'rgba(38,74,94,0.02)']]);
        ctx.beginPath();
        ctx.moveTo(side * 23, -7.6);
        ctx.quadraticCurveTo(side * 11, -10, side * 5, -4);
        ctx.quadraticCurveTo(side * 12, 2, side * 22, 3);
        ctx.closePath();
        ctx.fill();
      }
      // Icicle beard under the chin.
      for (let i = 0; i < 5; i += 1) {
        const x = -8 + i * 4;
        polyPath(ctx, [[x - 1.6, 24.2], [x + 1.6, 24.2], [x + 0.4, 30 - (i % 2) * 2]]);
        ctx.fillStyle = '#d9f2ff'; ctx.fill();
        ctx.strokeStyle = '#8fc2d8'; ctx.lineWidth = 0.6; ctx.stroke();
      }
      // Frost crust across the brow and jaw.
      ctx.fillStyle = 'rgba(240,252,255,0.4)';
      ctx.beginPath();
      ctx.moveTo(-28, -17.4); ctx.lineTo(-14, -20); ctx.lineTo(-2, -16.4); ctx.lineTo(10, -20); ctx.lineTo(28, -17.4);
      ctx.lineTo(26.4, -13.6); ctx.lineTo(0, -12.6); ctx.lineTo(-26.4, -13.6); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 7; i += 1) {
        const x = -20 + i * 6.4;
        line(ctx, 'rgba(255,255,255,0.45)', 0.8, [[x, -17.8], [x + (i % 2 ? 1.4 : -1.2), -14]]);
      }
      // Frozen scar.
      line(ctx, 'rgba(255,255,255,0.7)', 1.2, [[-23, -3], [-15, 6], [-18, 13]]);
      line(ctx, 'rgba(120,190,215,0.5)', 0.7, [[-22, -2], [-14.6, 6]]);
    }
    if (id === 'moss') {
      // Carved sockets, painted under the eyes so the embers stay hot.
      for (const side of [-1, 1]) {
        ctx.fillStyle = rad(ctx, side * 9.4, -0.2, 0.5, side * 9.4, -0.6, 8.6, [[0, 'rgba(10,14,10,0.6)'], [0.7, 'rgba(10,14,10,0.22)'], [1, 'rgba(10,14,10,0)']]);
        ctx.fillRect(side * 9.4 - 10, -10, 20, 18);
      }
      // Rune cracks with a molten core.
      for (const pts of [
        [[-14, 2], [-9, 7], [-11, 13], [-6, 18]],
        [[13, 4], [10, 9], [13, 14]],
        [[-2, -13], [1, -7], [-1, -1]],
      ]) {
        line(ctx, 'rgba(20,26,18,0.55)', 2.6, pts);
        line(ctx, `${info.glow}66`, 1.4, pts);
      }
      speckle(ctx, 33, 10, 'rgba(255,190,80,0.5)', 0.6, { x: -16, y: 0, w: 30, h: 18 });
      // Moss patches on the cheek and crown.
      for (const [x, y, r] of [[-20, -6, 2.6], [-16, -3, 2], [18, 10, 2.4], [21, 13, 1.8]]) oval(ctx, x, y, r, r * 0.7, '#5f7d44');
    }
    if (id === 'zuri') {
      // Gold mask lines and a jaw wrap.
      ctx.globalAlpha = 0.9;
      for (const side of [-1, 1]) {
        line(ctx, info.accent, 1.4, [[side * 24, -9.4], [side * 16.6, -8.2]]);
        line(ctx, info.accent, 1.1, [[side * 24, 6.2], [side * 17, 7.4]]);
        line(ctx, info.accent, 0.9, [[side * 22, 11.6], [side * 15.6, 13]]);
      }
      ctx.globalAlpha = 1;
      // Dark wrap across the lower jaw.
      ctx.fillStyle = 'rgba(24,12,34,0.5)';
      ctx.beginPath();
      ctx.moveTo(-20, 19); ctx.quadraticCurveTo(0, 15, 20, 19);
      ctx.lineTo(17, 23); ctx.quadraticCurveTo(0, 21, -17, 23); ctx.closePath(); ctx.fill();
    }
    if (id === 'toru') {
      // Patina streaks on bronze skin.
      for (const [x, y, len] of [[-17, -2, 7], [-13, 6, 5], [19, -4, 6], [15, 9, 4]]) {
        line(ctx, 'rgba(85,150,125,0.45)', 1.1, [[x, y], [x + 1.2, y + len]]);
      }
      line(ctx, 'rgba(255,246,226,0.16)', 1, [[-20, 6], [-16, 13]]);
    }
    if (id === 'tara') {
      // A thin scar under the visor line.
      line(ctx, 'rgba(255,220,200,0.4)', 0.9, [[-14, 12], [-9, 20]]);
    }
    if (id === 'bolt') {
      // Chipped hazard plate and scratched serial.
      ctx.save();
      ctx.translate(20, -13);
      ctx.rotate(0.28);
      ctx.fillStyle = `${info.accent}`;
      ctx.beginPath(); ctx.roundRect(-4.4, -3.2, 8.8, 6.4, 1.4); ctx.fill();
      ctx.fillStyle = '#232a31';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-4 + i * 3.2, -3.2); ctx.lineTo(-2.4 + i * 3.2, -3.2); ctx.lineTo(-4 + i * 3.2, 3.2); ctx.lineTo(-5.6 + i * 3.2, 3.2);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      line(ctx, 'rgba(255,255,255,0.18)', 0.7, [[-22, 18], [-15, 18.4]]);
      line(ctx, 'rgba(255,255,255,0.18)', 0.7, [[-22, 20], [-16.6, 20.3]]);
      // Paint chips along the jaw.
      shape(ctx, [[-16, 12], [-12.6, 11.4], [-13.4, 14.2]], '#3c4650');
      shape(ctx, [[13, 16], [16.4, 15.4], [15.6, 18.2]], '#3c4650');
    }
  });
}

// --- Gear behind the head --------------------------------------------------
function drawBack(ctx: Ctx, info: CharacterInfo, face: Face) {
  const id = info.id;
  const t = face.time;
  const motion = clamp(face.motion ?? 0, -1, 1);
  switch (id) {
    case 'milo': {
      // Blunt mohawk with shaved sides and a taped ear on one side.
      const sway = motion * 2.4 + Math.sin(t * 4.2) * 0.6;
      const crest = [
        [-19 + sway * 0.3, -19], [-22 + sway * 0.45, -33], [-14 + sway * 0.6, -35], [-12 + sway * 0.7, -47],
        [-2 + sway * 0.9, -43], [3 + sway, -53], [9 + sway * 0.9, -43], [17 + sway * 0.7, -47], [20 + sway * 0.5, -33], [19 + sway * 0.3, -20],
      ];
      shape(ctx, crest, info.hair, info.hairShade);
      // Lit facets down the right of the crest.
      shape(ctx, [[3, -52], [8.6, -43.4], [7.4, -39], [2, -45]], 'rgba(255,255,255,0.09)');
      shape(ctx, [[-12, -46], [-10, -39], [-5, -36], [-4, -42]], 'rgba(255,255,255,0.07)');
      line(ctx, 'rgba(255,255,255,0.16)', 1, [[3, -51], [8, -43]]);
      // Shaved stubble along the temples.
      for (let i = 0; i < 12; i += 1) {
        const side = i % 2 ? 1 : -1;
        oval(ctx, side * (23 + (i % 3) * 1.2), -18 + (i * 3.1) % 14, 0.35, 0.35, 'rgba(18,20,18,0.35)');
      }
      // Taped ear.
      oval(ctx, 27, 5, 4.4, 5.6, info.skin);
      oval(ctx, 27.4, 5.6, 2.8, 3.8, info.shade);
      line(ctx, '#e7dcc2', 1.6, [[25.4, 1.6], [29.6, 8.6]]);
      line(ctx, '#e7dcc2', 1.6, [[25, 4.4], [29.2, 11]]);
      break;
    }
    case 'ember': {
      // Layered flame crest that flickers with time.
      const tongue = (i: number) => Math.sin(t * 7 + i * 1.7) * 2.4;
      const flames = [
        { x: -16, h: 16, w: 7, lean: -4 },
        { x: -7, h: 26, w: 8, lean: 1 },
        { x: 2, h: 31, w: 9, lean: 4 },
        { x: 11, h: 22, w: 7, lean: 6 },
        { x: 17, h: 13, w: 6, lean: 5 },
      ];
      for (const [i, f] of flames.entries()) {
        const flick = tongue(i);
        // Outer flame, sooty red.
        shape(ctx, [[f.x - f.w, -22], [f.x + f.lean + flick, -24 - f.h], [f.x + f.w, -21]], info.hairShade);
        // Inner hot body.
        shape(ctx, [[f.x - f.w * 0.52, -23], [f.x + f.lean * 0.7 + flick * 0.6, -23 - f.h * 0.62], [f.x + f.w * 0.5, -22]], info.hair);
        shape(ctx, [[f.x - f.w * 0.22, -23.5], [f.x + f.lean * 0.4 + flick * 0.3, -23 - f.h * 0.34], [f.x + f.w * 0.2, -22.5]], '#ffd76a');
      }
      // Cracked horns, one snapped.
      const horn = [[-20, -22], [-28, -31], [-31, -42], [-24, -36], [-17, -25]];
      shape(ctx, horn, '#3a2a24', '#221512');
      line(ctx, 'rgba(255,150,80,0.5)', 0.9, [[-26, -31], [-28, -38]]);
      shape(ctx, [[19, -23], [23, -31], [27, -35], [24, -27], [22, -21]], '#463029', '#221512');
      break;
    }
    case 'bodo': {
      // A dark under-ruff that frames the pale face.
      for (let i = 0; i < 20; i += 1) {
        const angle = Math.PI * 0.6 + (i / 19) * Math.PI * 0.8;
        const x = Math.cos(angle) * 27;
        const y = Math.sin(angle) * 29 + 2;
        const len = 5 + ((i * 37) % 4);
        const tipX = Math.cos(angle) * (29 + len);
        const tipY = Math.sin(angle) * (31 + len) + 2;
        shape(ctx, [[x - 4, y - 3], [tipX, tipY], [x + 4, y + 2.6]], i % 2 ? info.shade : '#2f4a5a');
      }
      // Pale fur tufts on top, breathing gently.
      for (let i = 0; i < 20; i += 1) {
        const angle = Math.PI * 0.6 + (i / 19) * Math.PI * 0.8;
        const x = Math.cos(angle) * 27;
        const y = Math.sin(angle) * 29 + 2;
        const len = 6 + ((i * 37) % 4);
        const flap = Math.sin(t * 1.6 + i) * 0.6;
        const tipX = Math.cos(angle + flap * 0.04) * (28 + len);
        const tipY = Math.sin(angle + flap * 0.04) * (30 + len) + 2;
        shape(ctx, [[x - 3.2, y - 2.2], [tipX, tipY], [x + 3.2, y + 1.8]], i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? info.hair : info.hairShade);
      }
      // Branching ice antlers.
      for (const side of [-1, 1]) {
        const beam = [[side * 11, -19], [side * 24, -26], [side * 29, -37], [side * 37, -48], [side * 39, -40], [side * 38, -32], [side * 32, -38], [side * 31, -27], [side * 22, -20]];
        shape(ctx, beam, '#d6effc', '#7fb0c8');
        line(ctx, 'rgba(255,255,255,0.9)', 1.3, [[side * 14, -22], [side * 25, -29], [side * 30, -38]]);
        shape(ctx, [[side * 24, -27], [side * 39, -34], [side * 33, -40]], '#bfe5f7', '#7fb0c8');
        shape(ctx, [[side * 30, -40], [side * 40, -33], [side * 36, -30]], '#eafaff');
        line(ctx, 'rgba(120,190,215,0.6)', 0.8, [[side * 21, -24], [side * 27, -33]]);
      }
      break;
    }
    case 'moss': {
      // A broken stone crown of stacked slabs.
      const slabs: [number[][], string][] = [
        [[[-22, -18], [-19, -33], [-4, -35], [-6, -20]], '#6f7a6c'],
        [[[-6, -22], [-2, -42], [12, -39], [8, -22]], '#818c7d'],
        [[[8, -21], [14, -33], [24, -28], [21, -17]], '#616c60'],
      ];
      for (const [pts, tone] of slabs) {
        shape(ctx, pts, tone, '#3b443b');
        line(ctx, 'rgba(255,255,255,0.14)', 1, [pts[0], pts[1]]);
      }
      for (const [x, y, r] of [[-11, -31, 4], [3, -37, 3.4], [17, -27, 3]]) oval(ctx, x, y, r, r * 0.7, '#5f7d44');
      // Chip the crown with dust specks.
      speckle(ctx, 41, 9, 'rgba(200,210,190,0.25)', 0.6, { x: -24, y: -42, w: 48, h: 24 });
      break;
    }
    case 'zuri': {
      // Hood with two tall peaks, ears threaded through.
      for (const side of [-1, 1]) {
        const flap = Math.sin(t * 2.2 + side) * 0.8 + (face.mood === 'air' ? 2 : 0);
        shape(ctx, [[side * 9, -22], [side * 18, -41 + flap], [side * 27, -25], [side * 20, -19]], info.hair, info.hairShade);
        shape(ctx, [[side * 13, -24], [side * 18.6, -35 + flap], [side * 22, -24]], info.metal);
        shape(ctx, [[side * 15.4, -25], [side * 18.6, -31 + flap * 0.5], [side * 20.4, -25]], `${info.cheek}cc`);
      }
      // Hood cloth around the crown.
      ctx.beginPath();
      ctx.moveTo(-25, -14);
      ctx.quadraticCurveTo(-24, -32, 0, -33);
      ctx.quadraticCurveTo(24, -32, 25, -14);
      ctx.quadraticCurveTo(12, -24, 0, -24);
      ctx.quadraticCurveTo(-12, -24, -25, -14);
      ctx.closePath();
      ctx.fillStyle = info.hair; ctx.fill();
      line(ctx, 'rgba(255,255,255,0.12)', 1.2, [[-22, -17], [0, -29], [22, -17]]);
      // Gold hoop earring that swings.
      const swing = Math.sin(t * 2.6) * 0.22 + motion * 0.1;
      ctx.save();
      ctx.translate(24, 9);
      ctx.rotate(swing);
      ctx.strokeStyle = info.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 4, 2.8, 5, 0, 0, TAU); ctx.stroke();
      oval(ctx, 0, -0.4, 0.9, 0.9, info.accent);
      ctx.restore();
      break;
    }
    case 'toru': {
      // Layered shikoro neck guard flaring behind the head.
      for (const [spread, y0, tone] of [[33, 1, '#6a4a1c'], [30, 6, '#7d5a24'], [27, 11, '#92702f']] as [number, number, string][]) {
        ctx.beginPath();
        ctx.moveTo(-spread, y0);
        ctx.quadraticCurveTo(0, y0 - 7, spread, y0);
        ctx.lineTo(spread - 4, y0 + 10);
        ctx.quadraticCurveTo(0, y0 + 4, -spread + 4, y0 + 10);
        ctx.closePath();
        ctx.fillStyle = tone; ctx.fill();
        ctx.strokeStyle = '#3d2a10'; ctx.lineWidth = 1.3; ctx.stroke();
        line(ctx, 'rgba(255,224,160,0.24)', 0.9, [[-spread + 6, y0 + 1], [0, y0 - 3], [spread - 6, y0 + 1]]);
        for (let i = -3; i <= 3; i += 1) oval(ctx, i * (spread / 3.6), y0 + 4.4, 0.8, 0.8, '#4a2d0c');
      }
      // Golden kuwagata crest: two curved horns and a central fin.
      for (const side of [-1, 1]) {
        shape(ctx, [[side * 1.6, -29], [side * 7.4, -39], [side * 13.4, -46], [side * 16.6, -44], [side * 15, -37], [side * 9, -30]], '#c8912f', '#6d4a1c');
        line(ctx, 'rgba(255,236,176,0.75)', 1.2, [[side * 5, -32], [side * 12.4, -43]]);
        line(ctx, 'rgba(109,74,28,0.5)', 0.8, [[side * 8, -32], [side * 13, -40]]);
      }
      shape(ctx, [[-3.2, -29], [0, -48], [3.2, -29]], '#e0b45c', '#6d4a1c');
      shape(ctx, [[-1, -31], [0, -44], [1.2, -31]], '#ffe9b0');
      break;
    }
    case 'tara': {
      // Suit collar ring, antenna and a comms cable.
      ctx.strokeStyle = info.metal;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 2, 33, 32, 0, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(-1, 1, 32, 31, 0, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
      // Antenna with a live tip.
      line(ctx, info.metal, 2.2, [[19, -24], [26, -37], [29, -40]]);
      const live = 0.55 + Math.sin(t * 3.4) * 0.35;
      ctx.globalAlpha = live;
      oval(ctx, 29.4, -40.4, 3.4, 3.4, `${info.glow}55`);
      oval(ctx, 29.4, -40.4, 1.7, 1.7, info.glow);
      ctx.globalAlpha = 1;
      // Hose from ear cup.
      ctx.strokeStyle = '#2a3140';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-28, 6);
      ctx.bezierCurveTo(-38, 11, -37, 24, -26, 26);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-28.6, 5);
      ctx.bezierCurveTo(-37, 10.4, -36, 23, -26.6, 25.2);
      ctx.stroke();
      break;
    }
    case 'bolt': {
      // Angular chassis fins and a blade antenna.
      for (const [pts, tone] of [
        [[[-22, -18], [-34, -26], [-30, -8], [-22, -10]], '#4d5762'],
        [[[22, -18], [34, -26], [30, -8], [22, -10]], '#5f6a76'],
      ] as [number[][], string][]) shape(ctx, pts, tone, '#202730');
      line(ctx, 'rgba(255,255,255,0.2)', 1, [[-30, -22], [-24, -13]]);
      const wobble = Math.sin(t * 3.8) * 0.06 + motion * 0.05;
      ctx.save();
      ctx.translate(14, -26);
      ctx.rotate(-0.36 + wobble);
      shape(ctx, [[-1.8, 0], [1.6, 0], [0.6, -19], [-1.4, -19]], '#8a95a1', '#252d36');
      oval(ctx, 0, -19.6, 2, 2, '#c3902f');
      ctx.restore();
      // Cable looping from the jaw to the ear.
      ctx.strokeStyle = '#1b2128';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-23, 12);
      ctx.bezierCurveTo(-33, 15, -33, 26, -22, 28);
      ctx.stroke();
      line(ctx, 'rgba(255,255,255,0.14)', 0.8, [[-24, 13], [-30, 18]]);
      break;
    }
  }
}

// --- Gear on the face ------------------------------------------------------
function drawFront(ctx: Ctx, info: CharacterInfo, face: Face) {
  const id = info.id;
  switch (id) {
    case 'milo': {
      // A single riveted iron brow band, strapped around the temples.
      const band = [[-27, -20], [-13, -22], [0, -19], [13, -22], [27, -20], [26.4, -11], [13, -12.6], [0, -10.4], [-13, -12.6], [-26.4, -11]];
      // Strap shadow on the skin.
      clipSkull(ctx, info, () => {
        ctx.fillStyle = lin(ctx, 0, -12, 0, -2, [[0, 'rgba(10,8,10,0.3)'], [1, 'rgba(10,8,10,0)']]);
        ctx.fillRect(-30, -13, 60, 12);
      });
      clipSkull(ctx, info, () => {
        polyPath(ctx, band);
        ctx.fillStyle = lin(ctx, -20, -22, 16, -10, [[0, '#d5dadd'], [0.4, info.metal], [0.75, '#7d868b'], [1, '#4d565c']]);
        ctx.fill();
      });
      polyPath(ctx, band);
      ctx.strokeStyle = '#394147';
      ctx.lineWidth = 1.7;
      ctx.stroke();
      // Lit top bevel and a dark lower lip.
      line(ctx, 'rgba(255,255,255,0.62)', 1, [[-21, -20.4], [-12, -21.4], [0, -18.8], [13, -21.4], [21, -20.2]]);
      line(ctx, '#30373c', 1.6, [[-24, -12.6], [-12, -14], [0, -11.6], [13, -14], [24, -12.6]]);
      // Rivets.
      for (const x of [-19, -8, 8, 19]) {
        oval(ctx, x + 0.4, -16.8, 1.4, 1.4, 'rgba(0,0,0,0.4)');
        oval(ctx, x, -17.2, 1.1, 1.1, '#4f585e');
        oval(ctx, x - 0.3, -17.5, 0.45, 0.45, 'rgba(255,255,255,0.8)');
      }
      // A chipped notch where a boot met the band.
      shape(ctx, [[-14.6, -22.2], [-11.4, -21.8], [-13, -18.4]], '#2d343a');
      // Leather straps running to the ears.
      line(ctx, '#3a2a20', 2.4, [[-26.6, -14], [-28.6, -4], [-27.6, 6]]);
      line(ctx, '#3a2a20', 2.4, [[26.6, -14], [28.6, -4], [27.6, 6]]);
      line(ctx, 'rgba(255,220,170,0.2)', 0.7, [[-27, -13], [-28.2, -4]]);
      break;
    }
    case 'ember': {
      // Molten crack across the forehead plate line.
      line(ctx, `${info.glow}77`, 2.6, [[-9, -15], [-4, -10], [-6, -5]]);
      line(ctx, '#ffe3a0', 0.9, [[-9, -15], [-4, -10], [-6, -5]]);
      break;
    }
    case 'bodo': {
      // Breath vapour on the exhale.
      const cycle = (face.time * 0.55) % 1;
      if (cycle < 0.55) {
        for (let i = 0; i < 3; i += 1) {
          const p = cycle * 1.8 - i * 0.16;
          if (p <= 0) continue;
          ctx.globalAlpha = Math.max(0, 0.22 * (1 - p));
          oval(ctx, 1 + p * 7, 20 - p * 8, 2 + p * 4, 1.4 + p * 3, '#eaffff');
        }
        ctx.globalAlpha = 1;
      }
      // Frost plates on the cheekbones.
      for (const side of [-1, 1]) {
        ctx.fillStyle = rad(ctx, side * 21, 3.4, 0.4, side * 21, 3.4, 7.4, [
          [0, 'rgba(240,252,255,0.3)'], [0.6, 'rgba(240,252,255,0.12)'], [1, 'rgba(240,252,255,0)'],
        ]);
        ctx.fillRect(side * 21 - 8, -4, 16, 14);
        line(ctx, 'rgba(255,255,255,0.4)', 0.7, [[side * 24, 0.4], [side * 19.6, 1.6]]);
      }
      break;
    }
    case 'moss': {
      // A heavy stone brow slab with moss.
      const slab = [[-25, -16], [-11, -20], [0, -16], [11, -20], [25, -16], [24, -8.4], [0, -5.4], [-24, -8.4]];
      clipSkull(ctx, info, () => {
        polyPath(ctx, slab);
        ctx.fillStyle = lin(ctx, -20, -15, 16, 0, [[0, '#8b958a'], [0.55, '#6d786c'], [1, '#4a544a']]);
        ctx.fill();
      });
      polyPath(ctx, slab);
      ctx.strokeStyle = '#333c33'; ctx.lineWidth = 1.5; ctx.stroke();
      line(ctx, 'rgba(255,255,255,0.2)', 1, [[-21, -15], [0, -13.6], [21, -15]]);
      line(ctx, '#2f382f', 1.2, [[-17, -18], [-12, -10]]);
      line(ctx, '#2f382f', 0.9, [[16, -17], [12, -9]]);
      for (const [x, y, r] of [[-20, -17, 2.6], [-15, -19.4, 2], [18, -17, 2.2]]) oval(ctx, x, y, r, r * 0.7, '#5f7d44');
      // Sandstone teeth grit at the slab edge.
      break;
    }
    case 'zuri': {
      // Hood rim with gold stitch across the forehead.
      ctx.beginPath();
      ctx.moveTo(-26, -14);
      ctx.quadraticCurveTo(0, -22, 26, -14);
      ctx.lineTo(24, -9);
      ctx.quadraticCurveTo(0, -16, -24, -9);
      ctx.closePath();
      ctx.fillStyle = info.hair; ctx.fill();
      ctx.strokeStyle = `${info.accent}66`; ctx.lineWidth = 0.8; ctx.stroke();
      break;
    }
    case 'toru': {
      // Bronze kabuto: dome, brow visor, cheek guards.
      const dome = [[-30, -13], [-28, -27], [-14, -35], [4, -37], [21, -31], [29, -14], [0, -9]];
      clipSkull(ctx, info, () => {
        ctx.fillStyle = lin(ctx, 0, -10, 0, 8, [[0, 'rgba(10,8,6,0.45)'], [1, 'rgba(10,8,6,0)']]);
        ctx.fillRect(-30, -10, 60, 18);
      });
      clipSkull(ctx, info, () => {
        polyPath(ctx, dome);
        ctx.fillStyle = lin(ctx, -26, -32, 18, -10, [[0, '#f0cd85'], [0.4, info.metal], [0.75, '#8a5a22'], [1, '#4a2d0c']]);
        ctx.fill();
        for (let i = 0; i < 9; i += 1) {
          const x = -22 + (i * 53) % 44;
          const y = -30 + (i * 31) % 16;
          oval(ctx, x, y, 1.6, 1.1, 'rgba(255,236,190,0.12)');
        }
      });
      polyPath(ctx, dome);
      ctx.strokeStyle = '#42280b'; ctx.lineWidth = 1.8; ctx.stroke();
      line(ctx, 'rgba(255,250,224,0.55)', 1.2, [[-25, -24], [0, -33], [23, -24]]);
      line(ctx, 'rgba(255,226,160,0.3)', 0.8, [[-19, -20], [-6, -26]]);
      for (const [x, y] of [[-22, -20], [-11, -28], [3, -31], [16, -25], [24, -16]]) {
        oval(ctx, x + 0.4, y + 0.5, 1.5, 1.5, 'rgba(0,0,0,0.38)');
        oval(ctx, x, y, 1.15, 1.15, '#6d4a1c');
        oval(ctx, x - 0.3, y - 0.35, 0.5, 0.5, 'rgba(255,232,184,0.8)');
      }
      // Brow visor plate jutting out over the eyes.
      const visor = [[-30, -12], [30, -12], [27, -7.4], [0, -5.4], [-27, -7.4]];
      polyPath(ctx, visor);
      ctx.fillStyle = lin(ctx, 0, -12, 0, -5, [[0, '#c9994c'], [0.5, '#9a6b2b'], [1, '#5d3a12']]);
      ctx.fill();
      ctx.strokeStyle = '#3d2a10'; ctx.lineWidth = 1.5; ctx.stroke();
      line(ctx, 'rgba(255,238,190,0.5)', 1, [[-26, -11.2], [0, -9], [26, -11.2]]);
      // Cheek guards, lamellar.
      for (const side of [-1, 1]) {
        const guard = [[side * 29, -5], [side * 21, -2.4], [side * 20, 14], [side * 27, 17], [side * 30, 10]];
        polyPath(ctx, guard);
        ctx.fillStyle = lin(ctx, side * 29, -5, side * 20, 15, [[0, '#d3a558'], [0.5, '#9a6b2b'], [1, '#4f3110']]);
        ctx.fill();
        ctx.strokeStyle = '#42280b'; ctx.lineWidth = 1.3; ctx.stroke();
        line(ctx, 'rgba(255,246,210,0.4)', 0.9, [[side * 27, -2], [side * 23, 12]]);
        for (let i = 0; i < 3; i += 1) {
          line(ctx, 'rgba(74,45,12,0.7)', 1, [[side * 30, 0 + i * 4.2], [side * 21, 3 + i * 4.2]]);
          oval(ctx, side * 25, 1.6 + i * 4.2, 0.7, 0.7, '#e8c078');
        }
      }
      break;
    }
    case 'tara': {
      drawVisor(ctx, info, face);
      break;
    }
    case 'bolt': {
      drawBoltPlate(ctx, info, face);
      break;
    }
  }
}

// Tara: a scratched bubble visor with a live HUD behind the glass.
function drawVisor(ctx: Ctx, info: CharacterInfo, face: Face) {
  const t = face.time;
  const glass = () => {
    ctx.beginPath();
    ctx.moveTo(-27, -12);
    ctx.lineTo(27, -12);
    ctx.quadraticCurveTo(29, 8, 14, 10);
    ctx.lineTo(-14, 10);
    ctx.quadraticCurveTo(-29, 8, -27, -12);
    ctx.closePath();
  };
  clipSkull(ctx, info, () => {
    ctx.fillStyle = lin(ctx, 0, -14, 0, 11, [[0, '#123140'], [0.4, '#0c4655'], [1, '#061a22']]);
    ctx.fillRect(-30, -14, 60, 26);
    // Fog at the bottom of the visor.
    ctx.fillStyle = rad(ctx, 0, 11, 1, 0, 9, 20, [[0, 'rgba(180,240,255,0.16)'], [1, 'rgba(180,240,255,0)']]);
    ctx.fillRect(-30, 0, 60, 12);
    // HUD ticks.
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 8; i += 1) ctx.fillRect(-22 + i * 6.2, -10.4, 2.6, 0.8);
    ctx.globalAlpha = 1;
    // Scan sweep.
    const sweep = ((t * 14) % 30) - 15;
    ctx.fillStyle = `rgba(120,245,255,${0.1 + (face.charge ?? 0) * 0.12})`;
    ctx.fillRect(sweep, -12, 3.4, 22);
    // Eyes behind the glass: angled lenses with real lids.
    const open = eyeOpen(face);
    for (const side of [-1, 1]) {
      const x = side * 9.8 + clamp(face.gazeX ?? face.lookX * 0.5, -1.6, 1.6);
      const h = 1.5 + open * 1.8;
      const tilt = side * -0.16;
      // Socket shadow.
      oval(ctx, x, -1, 7.6, h + 3.4, 'rgba(2,26,34,0.55)');
      // Lens.
      ctx.save();
      ctx.translate(x, -1.2);
      ctx.rotate(tilt);
      ctx.fillStyle = rad(ctx, -1, -0.8, 0.3, 0, 0, 6.6, [
        [0, '#ffffff'], [0.22, info.glow], [0.7, '#127a8c'], [1, '#062a34'],
      ]);
      ctx.beginPath(); ctx.ellipse(0, 0, 5.4, safe(h), 0, 0, TAU); ctx.fill();
      // Slit pupil and a cool catchlight.
      ctx.fillStyle = '#04222a';
      ctx.beginPath(); ctx.ellipse(0.4, 0, 1.1, safe(h * 0.72), 0, 0, TAU); ctx.fill();
      oval(ctx, -1.6, -h * 0.42, 1.3, 0.8, 'rgba(255,255,255,0.9)');
      // Hooded lid.
      ctx.fillStyle = 'rgba(6,32,40,0.9)';
      ctx.beginPath();
      ctx.moveTo(-5.8, -h - 2.6); ctx.lineTo(5.8, -h - 2.6);
      ctx.lineTo(5.4, -h + 0.8); ctx.quadraticCurveTo(0, -h + 1.4, -5.4, -h + 0.6);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      // Glow spill on the visor.
      ctx.fillStyle = rad(ctx, x, -1, 0.4, x, -1, 12, [[0, `${info.glow}30`], [1, `${info.glow}00`]]);
      ctx.fillRect(x - 13, -13, 26, 24);
    }
    // Mouth behind glass.
    drawMouthMuted(ctx, face);
  });
  glass();
  // Glass body and reflections.
  ctx.fillStyle = lin(ctx, -24, -12, 20, 10, [[0, 'rgba(190,250,255,0.18)'], [0.45, 'rgba(90,200,220,0.06)'], [1, 'rgba(20,60,80,0.16)']]);
  glass(); ctx.fill();
  clipSkull(ctx, info, () => {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-22, -9); ctx.lineTo(-8, -2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-16, -11); ctx.lineTo(-4, -5.4); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(12, 7); ctx.lineTo(20, 0); ctx.stroke();
    // Cracks.
    ctx.strokeStyle = 'rgba(210,250,255,0.55)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(8, -11); ctx.lineTo(5, -4); ctx.lineTo(9, -1); ctx.lineTo(6, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -4); ctx.lineTo(1.4, -6.4); ctx.stroke();
  });
  glass();
  ctx.strokeStyle = info.metal;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  // Screws at the corners.
  for (const [x, y] of [[-24, -11], [24, -11], [-19, 9], [19, 9]]) {
    oval(ctx, x, y, 1.8, 1.8, '#5d6577');
    line(ctx, '#2a3140', 0.8, [[x - 1, y], [x + 1, y]]);
    oval(ctx, x - 0.4, y - 0.6, 0.5, 0.5, 'rgba(255,255,255,0.6)');
  }
}

function drawMouthMuted(ctx: Ctx, face: Face) {
  // A quieter mouth for behind-glass faces.
  const w = 6.6;
  const open = face.mood === 'happy' || face.mood === 'air' ? 3.4 : 1.3;
  polyPath(ctx, [[-w, 18], [w, 17.6], [w * 0.8, 19 + open], [0, 20 + open], [-w * 0.8, 19 + open]]);
  ctx.fillStyle = 'rgba(30,10,12,0.7)';
  ctx.fill();
  line(ctx, 'rgba(230,240,240,0.28)', 0.8, [[-w * 0.7, 18.4], [0, 19], [w * 0.7, 18.4]]);
}

// Bolt: mismatched optics, plated skull, jaw grille.
function drawBoltPlate(ctx: Ctx, info: CharacterInfo, face: Face) {
  const strain = clamp01(face.strain ?? 0);
  const open = eyeOpen(face);
  // Forehead plate.
  const brow = [[-27, -15], [-10, -22], [8, -22], [27, -15], [26, -6], [8, -4], [-8, -4], [-26, -6]];
  clipSkull(ctx, info, () => {
    polyPath(ctx, brow);
    ctx.fillStyle = lin(ctx, -24, -22, 16, -4, [[0, '#c9d1d9'], [0.45, info.metal], [1, '#5f6a76']]);
    ctx.fill();
  });
  polyPath(ctx, brow);
  ctx.strokeStyle = '#2b323b'; ctx.lineWidth = 1.5; ctx.stroke();
  line(ctx, 'rgba(255,255,255,0.5)', 0.9, [[-22, -16.6], [0, -20], [22, -16.6]]);
  line(ctx, '#39424c', 1.1, [[-18, -9.4], [18, -9.4]]);
  for (const [x, y] of [[-20, -13], [-7, -18.6], [7, -18.6], [20, -13]]) {
    oval(ctx, x + 0.4, y + 0.5, 1.4, 1.4, 'rgba(0,0,0,0.35)');
    oval(ctx, x, y, 1.05, 1.05, '#5b6672');
    oval(ctx, x - 0.3, y - 0.3, 0.45, 0.45, 'rgba(255,255,255,0.65)');
  }
  // Brow ridges built into the plating.
  for (const side of [-1, 1]) {
    shape(ctx, [[side * 3.4, -5.3], [side * 20, -8.6 - strain], [side * 20, -4.4], [side * 3.4, -2.6]], '#4a545f');
  }
  // Right optic: a big red lens in a housing.
  const lensX = 10.4;
  oval(ctx, lensX, -0.2, 8.4, 7.6, '#20272f');
  oval(ctx, lensX, -0.2, 7, 6.3, '#39434d');
  const pulse = 0.6 + Math.sin(face.time * 4) * 0.18 + (face.charge ?? 0) * 0.3;
  ctx.save();
  ctx.translate(lensX, -0.2);
  ctx.scale(1, Math.max(0.25, 0.9 * Math.min(1, open)));
  ctx.fillStyle = rad(ctx, 0, 0, 0.4, 0, 0, 5.6, [[0, '#ffd0bd'], [0.4, info.glow], [0.85, '#a11f14'], [1, '#2a0a08']]);
  ctx.beginPath(); ctx.ellipse(0, 0, 5.4, 5.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = rad(ctx, -1.4, -1.6, 0.3, 0, 0, 4, [[0, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]);
  ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 4.2, 0, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = `${info.glow}88`;
  ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(lensX, -0.2, 6.2, 5.6, 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 1;
  oval(ctx, lensX - 2.4, -2.6, 1.1, 0.9, 'rgba(255,255,255,0.75)');
  // Left optic: a narrow service slit, mismatched on purpose.
  const slitX = -10.6;
  oval(ctx, slitX, 0, 7.4, 4.6, '#20272f');
  ctx.save();
  ctx.translate(slitX, 0);
  ctx.scale(1, Math.max(0.3, Math.min(1, open)));
  ctx.fillStyle = lin(ctx, -6, 0, 6, 0, [[0, '#5a1109'], [0.5, info.glow], [1, '#5a1109']]);
  ctx.beginPath(); ctx.roundRect(-6.2, -1.9, 12.4, 3.8, 1.6); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,230,0.85)';
  ctx.beginPath(); ctx.roundRect(-5, -0.7, 4.6, 1.3, 0.6); ctx.fill();
  ctx.restore();
  // Temple arc reactor glow.
  const glow = 0.5 + Math.sin(face.time * 2.4) * 0.2 + (face.charge ?? 0) * 0.4;
  ctx.globalAlpha = clamp01(glow);
  oval(ctx, -21.5, 7, 3.4, 3.4, `${info.glow}55`);
  oval(ctx, -21.5, 7, 1.7, 1.7, info.glow);
  ctx.globalAlpha = 1;
  // Jaw grille is drawn by the mouth pass; add chin plating.
  oval(ctx, 0, 24, 4.4, 2.2, '#8d98a3');
  oval(ctx, 0, 23.6, 3.2, 1.4, '#c3ccd4');
}

// --- Finishing pass --------------------------------------------------------
function rimLight(ctx: Ctx, info: CharacterInfo, face: Face) {
  const charge = clamp01(face.charge ?? 0);
  // Warm key rim on the top-left contour.
  skullPath(ctx, info.build);
  ctx.strokeStyle = lin(ctx, -26, -26, 10, 12, [[0, 'rgba(255,246,224,0.7)'], [0.55, 'rgba(255,246,224,0)'], [1, 'rgba(255,246,224,0)']]);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Cool court rim on the shadow edge, hotter when charged.
  skullPath(ctx, info.build);
  ctx.strokeStyle = lin(ctx, 20, -24, -8, 20, [[0, `${info.glow}00`], [0.5, `${info.glow}${charge > 0.99 ? 'cc' : '66'}`], [1, `${info.glow}00`]]);
  ctx.lineWidth = charge > 0.99 ? 2.6 : 1.8;
  ctx.stroke();
  clipSkull(ctx, info, () => {
    // Specular family: forehead, cheekbone, nose tip, lower lip.
    ctx.fillStyle = rad(ctx, -6, -16, 0.4, -6, -16, 8, [[0, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]);
    ctx.fillRect(-18, -27, 26, 22);
    ctx.fillStyle = rad(ctx, 15, 4, 0.3, 15, 4, 5.4, [[0, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']]);
    ctx.fillRect(9, -3, 12, 12);
  });
  // Painted contour: softer on the lit edge, heavy on the shadow edge.
  skullPath(ctx, info.build);
  ctx.strokeStyle = lin(ctx, -26, -26, 22, 28, [[0, `${info.shade}cc`], [0.45, info.dark], [1, info.dark]]);
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawAura(ctx: Ctx, info: CharacterInfo, face: Face) {
  const charge = clamp01(face.charge ?? 0);
  if (charge > 0.99) {
    // Power is ready: hot flecks drifting off the temples.
    for (let i = 0; i < 5; i += 1) {
      const t = (face.time * 1.4 + i * 0.37) % 1;
      const side = i % 2 ? 1 : -1;
      const x = side * (26 + (i % 3) * 2) - side * t * 6;
      const y = 8 - t * 26;
      ctx.globalAlpha = (1 - t) * 0.8;
      oval(ctx, x, y, 1 + (1 - t), 1 + (1 - t), info.glow);
    }
    ctx.globalAlpha = 1;
  }
  if (face.frozen) {
    clipSkull(ctx, info, () => {
      ctx.fillStyle = 'rgba(150,230,255,0.24)';
      ctx.fillRect(-32, -32, 64, 64);
      for (let i = 0; i < 10; i += 1) {
        const x = -24 + ((i * 37) % 48);
        const y = -20 + ((i * 53) % 44);
        line(ctx, 'rgba(235,252,255,0.55)', 0.9, [[x, y], [x + 3, y + 2], [x + 1, y + 4]]);
      }
    });
  }
}

// Draws a head of radius ~29 around the origin. Shared by the court and menus.
export function drawHead(ctx: Ctx, id: CharacterId, face: Face) {
  const info = CHARACTERS[id];
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawBack(ctx, info, face);

  clipSkull(ctx, info, () => {
    paintSkin(ctx, info, face, true);
    paintPlanes(ctx, info, face, true);
  });

  // The face stays toward the camera; features only lean with the ball.
  const turn = clamp(face.lookX / 2.4, -1, 1);
  const yaw = turn * 3.2;
  ctx.save();
  ctx.translate(yaw, 0);
  drawMarks(ctx, info);
  drawNose(ctx, info);
  const visored = id === 'tara' || id === 'bolt';
  if (!visored) drawEyes(ctx, info, face);
  if (id !== 'tara') drawMouth(ctx, info, face);
  ctx.restore();

  drawFront(ctx, info, face);

  // The far cheek drops away as the head leans.
  if (Math.abs(turn) > 0.04) {
    clipSkull(ctx, info, () => {
      const far = turn > 0 ? -29 : 29;
      ctx.fillStyle = lin(ctx, far, -12, far + (turn > 0 ? 22 : -22), 14, [
        [0, 'rgba(8,10,16,0.28)'],
        [0.6, 'rgba(8,10,16,0.09)'],
        [1, 'rgba(8,10,16,0)'],
      ]);
      ctx.fillRect(-32, -34, 64, 68);
    });
  }

  // Gear shadows pushed back onto the skin after the plates go down.
  if (id === 'milo') {
    clipSkull(ctx, info, () => {
      ctx.fillStyle = lin(ctx, 0, -5, 0, 8, [[0, 'rgba(10,8,10,0.24)'], [1, 'rgba(10,8,10,0)']]);
      ctx.fillRect(-30, -6, 60, 16);
    });
  }
  if (id === 'toru' || id === 'tara') {
    clipSkull(ctx, info, () => {
      ctx.fillStyle = lin(ctx, 0, 10, 0, 22, [[0, 'rgba(6,10,14,0.2)'], [1, 'rgba(6,10,14,0)']]);
      ctx.fillRect(-30, 10, 60, 14);
    });
  }

  drawAura(ctx, info, face);
  rimLight(ctx, info, face);
}
