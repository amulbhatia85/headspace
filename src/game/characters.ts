import { HELMETS, type HelmetChoice } from './helmets';
import type { PowerId } from './powers';

// The cast is sculpted and lit in 3D by tools/characters, then drawn from
// sprite sheets in public/characters. Everything is in head space around the
// origin (radius 29) and is shared by the court and menus.
export const CHARACTER_IDS = ['milo', 'ember', 'bodo', 'moss', 'zuri', 'toru', 'tara', 'bolt'] as const;
export type CharacterId = typeof CHARACTER_IDS[number];

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  role: string;
  text: string;
  // Signature power. Looks never change speed, jump or strength.
  power: PowerId;
  main: string;
  dark: string;
  accent: string;
}

export const CHARACTERS: Record<CharacterId, CharacterInfo> = {
  milo: { id: 'milo', name: 'Milo', role: 'The captain', text: 'First on court, last to leave. The headband stays on.', power: 'fire', main: '#d8402c', dark: '#5c1710', accent: '#ff7a5c' },
  ember: { id: 'ember', name: 'Ember', role: 'The spark', text: 'Hair like a bonfire and a smash to match.', power: 'fire', main: '#f0641e', dark: '#6b2408', accent: '#ffa64a' },
  bodo: { id: 'bodo', name: 'Bodo', role: 'The old hand', text: 'Forty winters of volleyball. Still cool at match point.', power: 'freeze', main: '#2f7fb8', dark: '#12374f', accent: '#7cc8f2' },
  moss: { id: 'moss', name: 'Moss', role: 'The boulder', text: 'Carved from a mountain. Very hard to get a ball past.', power: 'giant', main: '#5f8a35', dark: '#263a14', accent: '#a9d36a' },
  zuri: { id: 'zuri', name: 'Zuri', role: 'The trickster', text: 'Headset on, beat up. You never see where it bends.', power: 'curve', main: '#8a3fe0', dark: '#34135c', accent: '#c78bff' },
  toru: { id: 'toru', name: 'Toru', role: 'The guardian', text: 'Defence first. The helmet has saved more than points.', power: 'shield', main: '#128a82', dark: '#073c39', accent: '#4fe0d0' },
  tara: { id: 'tara', name: 'Tara', role: 'The astronaut', text: 'Back from orbit and missing zero gravity.', power: 'gravity', main: '#e8671a', dark: '#5c2506', accent: '#ffae6b' },
  bolt: { id: 'bolt', name: 'Bolt', role: 'The machine', text: 'Calculates every angle, then does a victory dance.', power: 'freeze', main: '#2d8fe0', dark: '#0f3a61', accent: '#7fd4ff' },
};

export const isCharacterId = (value: unknown): value is CharacterId => CHARACTER_IDS.includes(value as CharacterId);

export type Mood = 'calm' | 'focus' | 'air' | 'happy' | 'sad' | 'shock';
export interface Face {
  mood: Mood;
  // -2.3 to 2.3: where the ball is, left to right.
  lookX: number;
  lookY: number;
  blink: boolean;
  time: number;
  motion?: number;
  strain?: number;
  charge?: number;
  frozen?: boolean;
  helmet?: HelmetChoice;
}

type Ctx = CanvasRenderingContext2D;
const RADIUS = 29;

// ---- sprite sheets
const CELL = 208;
// These must match tools/characters/build.py.
const MOOD_ROWS: Record<Mood | 'blink', number> = { calm: 0, blink: 1, focus: 2, air: 3, happy: 4, sad: 5, shock: 6 };
const YAWS = 5;
const HEAD = { half: 1.72 * RADIUS, y: -0.12 * RADIUS };
const KIT = { half: 1.55 * RADIUS, y: 0.72 * RADIUS };

// Relative to the page, so the game also works from a subfolder.
export const characterAsset = (name: string) => `characters/${name}.webp`;

const sheets = new Map<string, HTMLImageElement>();
let preloading = false;

// Starts loading on first use and returns the sheet once it can be drawn.
function sheet(name: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let image = sheets.get(name);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.src = characterAsset(name);
    sheets.set(name, image);
  }
  if (!preloading) {
    // Fetch the rest of the cast quietly, so a new rival never pops in late.
    preloading = true;
    setTimeout(() => CHARACTER_IDS.forEach((id) => sheet(id)), 1200);
  }
  return image.complete && image.naturalWidth > 0 ? image : null;
}

// Shown for the moment before a sheet arrives.
function drawPlaceholder(ctx: Ctx, info: { main: string; dark: string; accent: string }) {
  const shade = ctx.createRadialGradient(-10, -13, 3, 0, 0, RADIUS + 3);
  shade.addColorStop(0, info.accent);
  shade.addColorStop(0.6, info.main);
  shade.addColorStop(1, info.dark);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS, 0, Math.PI * 2);
  ctx.fill();
}

// Draws a head of radius 29 around the origin.
export function drawHead(ctx: Ctx, id: CharacterId, face: Face) {
  const { charge = 0, strain = 0, motion = 0, helmet = 'none' } = face;
  const info = helmet === 'none' ? CHARACTERS[id] : HELMETS[helmet];
  if (charge >= 1) {
    // A full power meter lights the character from behind.
    const glow = ctx.createRadialGradient(0, 0, RADIUS * 0.8, 0, 0, RADIUS * 1.65);
    glow.addColorStop(0, `${info.accent}8c`);
    glow.addColorStop(1, `${info.accent}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, RADIUS * 1.65, 0, Math.PI * 2);
    ctx.fill();
  }
  const image = sheet(helmet === 'none' ? id : `helm-${helmet}`);
  if (!image) { drawPlaceholder(ctx, info); return; }
  const shut = face.blink && face.mood !== 'happy' && face.mood !== 'shock';
  const row = MOOD_ROWS[shut ? 'blink' : face.mood];
  const turn = Math.max(-1, Math.min(1, face.lookX / 2.3));
  const column = Math.round((turn + 1) / 2 * (YAWS - 1));
  ctx.save();
  ctx.rotate(motion * 0.05);
  ctx.scale(1 + strain * 0.03, 1 - strain * 0.03);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, column * CELL, row * CELL, CELL, CELL, -HEAD.half, HEAD.y - HEAD.half, HEAD.half * 2, HEAD.half * 2);
  ctx.restore();
}

// ---- body
export const POSES = { stand: 0, run: 1, rise: 9, fall: 10, set: 11, cheer: 12, slump: 14, dash: 15, smash: 16 } as const;
export const RUN_FRAMES = 8;

// The team kit, in the player's side color. Sprites face right; flip for left.
export function drawBody(ctx: Ctx, side: 0 | 1, pose: number, flip: boolean) {
  const image = sheet('kit');
  if (!image) {
    ctx.fillStyle = side === 0 ? '#2f9a5a' : '#f0703c';
    ctx.beginPath();
    ctx.roundRect(-18, 24, 36, 24, 9);
    ctx.fill();
    return;
  }
  ctx.save();
  if (flip) ctx.scale(-1, 1);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, pose * CELL, side * CELL, CELL, CELL, -KIT.half, KIT.y - KIT.half, KIT.half * 2, KIT.half * 2);
  ctx.restore();
}
