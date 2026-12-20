import type { PowerId } from './powers';

export const CHARACTER_IDS = ['milo', 'ember', 'bodo', 'moss', 'zuri', 'toru', 'tara', 'bolt'] as const;
export type CharacterId = typeof CHARACTER_IDS[number];

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  text: string;
  // Signature power. Looks never change speed, jump or strength.
  power: PowerId;
  main: string;
  dark: string;
  skin: string;
  cheek: string;
}

export const CHARACTERS: Record<CharacterId, CharacterInfo> = {
  milo: { id: 'milo', name: 'Milo', text: 'Court regular. Never takes the headband off.', power: 'fire', main: '#5f9163', dark: '#31533d', skin: '#f0dcae', cheek: '#e3b98a' },
  ember: { id: 'ember', name: 'Ember', text: 'A quick fox with a short fuse and a hot smash.', power: 'fire', main: '#e2763a', dark: '#8a3c1a', skin: '#fff0dc', cheek: '#f6b68c' },
  bodo: { id: 'bodo', name: 'Bodo', text: 'A polar bear who stays cool at match point.', power: 'freeze', main: '#f1f6f9', dark: '#56788f', skin: '#ffffff', cheek: '#cfe2ee' },
  moss: { id: 'moss', name: 'Moss', text: 'A gentle boulder. Hard to get a ball past.', power: 'giant', main: '#929b90', dark: '#4d574f', skin: '#c3cabb', cheek: '#a9b3a0' },
  zuri: { id: 'zuri', name: 'Zuri', text: 'A sly cat. You never see where it bends.', power: 'curve', main: '#8560c2', dark: '#42296f', skin: '#eadcf8', cheek: '#cfaee8' },
  toru: { id: 'toru', name: 'Toru', text: 'A patient turtle. Defence first, snacks second.', power: 'shield', main: '#46a08c', dark: '#1f5a50', skin: '#cdebcd', cheek: '#a4d3a6' },
  tara: { id: 'tara', name: 'Tara', text: 'An astronaut who misses zero gravity.', power: 'gravity', main: '#f4f3ee', dark: '#5b5f7c', skin: '#c98e63', cheek: '#b87450' },
  bolt: { id: 'bolt', name: 'Bolt', text: 'A friendly robot. Calculates, then celebrates.', power: 'freeze', main: '#93a9bf', dark: '#3c5168', skin: '#20313f', cheek: '#2d4658' },
};

export const isCharacterId = (value: unknown): value is CharacterId => CHARACTER_IDS.includes(value as CharacterId);

export type Mood = 'calm' | 'focus' | 'air' | 'happy' | 'sad' | 'shock';
export interface Face { mood: Mood; lookX: number; lookY: number; blink: boolean; time: number }

const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rotation = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fill();
}

function shape(ctx: Ctx, points: number[][], fill: string, outline?: string) {
  ctx.beginPath();
  points.forEach(([x, y], i) => { if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function line(ctx: Ctx, color: string, width: number, points: number[][]) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach(([x, y], i) => { if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.stroke();
}

// Ears, antennae and tails that sit behind the head.
function drawBack(ctx: Ctx, id: CharacterId, info: CharacterInfo, time: number) {
  const twitch = Math.sin(time * 1.3) > 0.94 ? 3 : 0;
  switch (id) {
    case 'milo': {
      const flap = Math.sin(time * 5) * 2;
      shape(ctx, [[-25, -15], [-41, -13 + flap], [-34, -8 + flap], [-38, 0 + flap], [-25, -7]], '#f8efcf', info.dark);
      break;
    }
    case 'ember':
      for (const side of [-1, 1]) {
        shape(ctx, [[side * 26, -10], [side * 25, -46 + (side > 0 ? twitch : 0)], [side * 5, -27]], info.main, info.dark);
        shape(ctx, [[side * 22, -18], [side * 22, -37], [side * 11, -26]], '#5a2a1c');
      }
      break;
    case 'bodo':
      for (const side of [-1, 1]) {
        oval(ctx, side * 21, -23, 10, 10, info.dark);
        oval(ctx, side * 21, -23, 8.2, 8.2, info.main);
        oval(ctx, side * 21, -22, 4.5, 4.5, '#b9d0de');
      }
      break;
    case 'zuri':
      for (const side of [-1, 1]) {
        shape(ctx, [[side * 27, -8], [side * 29, -38 + (side < 0 ? twitch : 0)], [side * 7, -27]], info.main, info.dark);
        shape(ctx, [[side * 23, -17], [side * 25, -31], [side * 13, -25]], '#d9a7dd');
      }
      break;
    case 'tara':
      line(ctx, info.dark, 2.5, [[16, -24], [22, -38]]);
      oval(ctx, 22, -40, 4, 4, '#f08a3c');
      break;
    case 'bolt': {
      line(ctx, info.dark, 3, [[0, -28], [0, -41]]);
      const glow = 0.5 + Math.sin(time * 4) * 0.5;
      oval(ctx, 0, -43, 6, 6, `rgba(255, 196, 64, ${0.25 + glow * 0.35})`);
      oval(ctx, 0, -43, 4, 4, '#ffc440');
      for (const side of [-1, 1]) {
        ctx.fillStyle = info.dark;
        ctx.beginPath();
        ctx.roundRect(side > 0 ? 26 : -34, -9, 8, 18, 3);
        ctx.fill();
      }
      break;
    }
  }
}

// Hair, helmets and markings that sit on top of the face.
function drawFront(ctx: Ctx, id: CharacterId, info: CharacterInfo) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 28.3, 0, TAU);
  ctx.clip();
  switch (id) {
    case 'milo':
      ctx.fillStyle = '#6b4528';
      ctx.beginPath();
      ctx.moveTo(-30, -12);
      ctx.quadraticCurveTo(-20, -18, -12, -14);
      ctx.quadraticCurveTo(0, -19, 10, -14);
      ctx.quadraticCurveTo(20, -18, 30, -12);
      ctx.lineTo(30, -32);
      ctx.lineTo(-30, -32);
      ctx.fill();
      ctx.fillStyle = '#f8efcf';
      ctx.fillRect(-30, -18, 60, 8.5);
      ctx.fillStyle = '#d8604a';
      ctx.fillRect(-30, -14.8, 60, 2.4);
      break;
    case 'ember':
      shape(ctx, [[-9, -30], [0, -8], [9, -30]], '#fff0dc');
      break;
    case 'bodo':
      ctx.fillStyle = '#3f8fc0';
      ctx.fillRect(-30, 20, 60, 12);
      ctx.fillStyle = '#e8f4fb';
      for (const x of [-18, -4, 10, 24]) ctx.fillRect(x, 20, 4, 12);
      break;
    case 'moss':
      for (const [x, y, r] of [[-20, -23, 11], [-7, -28, 12], [8, -27, 12], [21, -21, 10]]) oval(ctx, x, y, r, r * 0.8, '#6f9a4a');
      for (const [x, y] of [[-14, -25], [2, -24], [15, -26]]) oval(ctx, x, y, 3, 2, '#92bd62');
      line(ctx, '#6b756a', 1.8, [[18, -8], [23, -2], [20, 4]]);
      line(ctx, '#6b756a', 1.8, [[-25, 8], [-20, 13]]);
      break;
    case 'zuri':
      for (const x of [-8, 0, 8]) line(ctx, info.dark, 2.6, [[x, -28], [x * 0.75, -20]]);
      break;
    case 'toru':
      ctx.fillStyle = '#93703a';
      ctx.beginPath();
      ctx.arc(0, -6, 29, Math.PI, TAU);
      ctx.fill();
      for (const [x, y] of [[0, -22], [-17, -17], [17, -17]]) {
        shape(ctx, [[x - 7, y], [x - 3.5, y - 6], [x + 3.5, y - 6], [x + 7, y], [x + 3.5, y + 6], [x - 3.5, y + 6]], '#b98f4e', '#6e5128');
      }
      ctx.fillStyle = '#d9b36c';
      ctx.fillRect(-30, -9, 60, 4);
      break;
    case 'tara':
      ctx.fillStyle = '#2e2433';
      ctx.beginPath();
      ctx.moveTo(-21, 1);
      ctx.quadraticCurveTo(-20, -14, 0, -13);
      ctx.quadraticCurveTo(20, -14, 21, 1);
      ctx.quadraticCurveTo(12, -8, 3, -6);
      ctx.quadraticCurveTo(-10, -9, -21, 1);
      ctx.fill();
      break;
  }
  ctx.restore();
  switch (id) {
    case 'milo': line(ctx, info.dark, 2, [[-28, -8], [-28, -8]]); break;
    case 'moss':
      oval(ctx, 14, -33, 3, 3, '#f6d24e');
      for (let i = 0; i < 5; i++) oval(ctx, 14 + Math.cos(i * TAU / 5) * 4.6, -33 + Math.sin(i * TAU / 5) * 4.6, 2.6, 2.6, '#fff7ea');
      oval(ctx, 14, -33, 2.3, 2.3, '#f0b93f');
      break;
    case 'zuri':
      for (const side of [-1, 1]) {
        line(ctx, '#6b4b9e', 1.3, [[side * 17, 10], [side * 33, 7]]);
        line(ctx, '#6b4b9e', 1.3, [[side * 17, 13], [side * 32, 15]]);
      }
      break;
    case 'tara': {
      ctx.strokeStyle = '#8b90b0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 5, 22.5, 19.5, 0, 0, TAU);
      ctx.stroke();
      for (const side of [-1, 1]) oval(ctx, side * 27, 4, 5, 8, '#f08a3c');
      ctx.strokeStyle = '#ffffffcc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 5, 18, 15.5, 0, Math.PI * 1.1, Math.PI * 1.35);
      ctx.stroke();
      break;
    }
  }
}

function drawFace(ctx: Ctx, id: CharacterId, info: CharacterInfo, face: Face) {
  const { mood, lookX, lookY, blink } = face;
  if (id === 'bolt') {
    ctx.save();
    ctx.shadowColor = '#57e0ee';
    ctx.shadowBlur = 5;
    const glow = mood === 'sad' ? '#7fa6ff' : mood === 'shock' ? '#ffb04a' : '#63ecf2';
    for (const side of [-1, 1]) {
      const x = side * 8.5 + lookX;
      const y = 3 + lookY;
      if (mood === 'happy') line(ctx, glow, 3, [[x - 4, y + 2], [x, y - 3], [x + 4, y + 2]]);
      else if (blink || mood === 'sad') line(ctx, glow, 3, [[x - 4, y + (mood === 'sad' ? side * -1.5 : 0)], [x + 4, y + (mood === 'sad' ? side * 1.5 : 0)]]);
      else {
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.roundRect(x - 3.5, y - (mood === 'focus' ? 2.2 : 5), 7, mood === 'focus' ? 4.4 : 10, 2.5);
        ctx.fill();
      }
    }
    if (mood === 'happy') line(ctx, glow, 2.4, [[-7, 13], [-3, 17], [3, 17], [7, 13]]);
    else if (mood === 'sad') line(ctx, glow, 2.4, [[-6, 17], [0, 14], [6, 17]]);
    else if (mood === 'air' || mood === 'shock') { ctx.strokeStyle = glow; ctx.lineWidth = 2.4; ctx.strokeRect(-4, 12, 8, 6); }
    else line(ctx, glow, 2.4, [[-6, 15], [6, 15]]);
    ctx.restore();
    return;
  }

  const ink = id === 'bodo' ? '#2f4a5c' : info.dark;
  for (const side of [-1, 1]) {
    const x = side * 8.5;
    if (mood === 'happy') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, 5, 4.6, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (blink) line(ctx, ink, 2.4, [[x - 4, 4], [x + 4, 4]]);
    else {
      const wide = mood === 'shock' ? 1.25 : 1;
      oval(ctx, x, 3, 5.2 * wide, 5.8 * wide, '#fffdf7');
      ctx.strokeStyle = `${ink}66`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, 3, 5.2 * wide, 5.8 * wide, 0, 0, TAU);
      ctx.stroke();
      const pupil = mood === 'shock' ? 1.8 : 3;
      oval(ctx, x + lookX, 3 + lookY, pupil, pupil * 1.15, ink);
      oval(ctx, x + lookX + 0.9, 2 + lookY, 0.95, 0.95, '#ffffff');
      if (mood === 'focus') {
        // Lowered lids make the determined look.
        ctx.fillStyle = id === 'tara' ? info.skin : info.skin;
        ctx.beginPath();
        ctx.moveTo(x - side * -7, -5);
        ctx.lineTo(x + side * 7, -5);
        ctx.lineTo(x + side * 7, -3.4);
        ctx.lineTo(x - side * 7, 1);
        ctx.lineTo(x - side * 7, -5);
        ctx.fill();
      }
    }
  }
  const brow = id === 'moss' ? 3.4 : 2;
  if (mood === 'focus') for (const side of [-1, 1]) line(ctx, ink, brow, [[side * 14, -6], [side * 4, -1.5]]);
  else if (mood === 'sad' || mood === 'shock') for (const side of [-1, 1]) line(ctx, ink, brow, [[side * 14, -3], [side * 5, -7]]);
  else if (id === 'moss' || id === 'milo') for (const side of [-1, 1]) line(ctx, ink, brow, [[side * 13, -6], [side * 5, -6]]);

  oval(ctx, -15, 12, 3.6, 2, info.cheek);
  oval(ctx, 15, 12, 3.6, 2, info.cheek);
  if (id === 'ember' || id === 'zuri') shape(ctx, [[-2.6, 8.5], [2.6, 8.5], [0, 11.5]], id === 'zuri' ? '#c567a0' : '#4a2415');
  if (id === 'bodo') oval(ctx, 0, 9.5, 4, 2.8, '#33495a');

  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'happy') {
    ctx.moveTo(-7, 12.5);
    ctx.quadraticCurveTo(0, 25, 7, 12.5);
    ctx.closePath();
    ctx.fillStyle = '#7a2f33';
    ctx.fill();
    ctx.stroke();
    oval(ctx, 0, 17.6, 3, 1.8, '#e88a86');
  } else if (mood === 'air' || mood === 'shock') {
    ctx.ellipse(0, 15.5, 4, mood === 'shock' ? 4.6 : 3.4, 0, 0, TAU);
    ctx.fillStyle = '#7a2f33';
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'sad') {
    ctx.moveTo(-5, 18);
    ctx.quadraticCurveTo(0, 13, 5, 18);
    ctx.stroke();
  } else if (mood === 'focus') {
    ctx.moveTo(-4, 15.5);
    ctx.lineTo(5, 14.5);
    ctx.stroke();
  } else {
    ctx.moveTo(-5, 14);
    ctx.quadraticCurveTo(1, 19, 6, 13.5);
    ctx.stroke();
  }
}

// Draws a head of radius 29 around the origin. Shared by the court and menus.
export function drawHead(ctx: Ctx, id: CharacterId, face: Face) {
  const info = CHARACTERS[id];
  ctx.lineJoin = 'round';
  drawBack(ctx, id, info, face.time);
  const shade = ctx.createRadialGradient(-9, -12, 5, 0, 0, 34);
  shade.addColorStop(0, '#ffffff59');
  shade.addColorStop(0.45, '#ffffff00');
  shade.addColorStop(1, '#1c2b3a3d');
  oval(ctx, 0, 0, 29, 29, info.main);
  if (id === 'bolt') {
    ctx.fillStyle = info.skin;
    ctx.beginPath();
    ctx.roundRect(-21, -9, 42, 31, 11);
    ctx.fill();
  } else if (id === 'ember') {
    for (const side of [-1, 1]) oval(ctx, side * 10, 11, 15, 14, info.skin);
  } else oval(ctx, 0, 7, 21.5, 18, info.skin);
  drawFace(ctx, id, info, face);
  drawFront(ctx, id, info);
  oval(ctx, 0, 0, 29, 29, '#00000000');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(0, 0, 29, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = info.dark;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 29, 0, TAU);
  ctx.stroke();
}
