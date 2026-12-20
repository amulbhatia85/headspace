import assert from 'node:assert/strict';
import { CHARACTER_IDS, drawHead, type Mood } from '../src/game/characters';
import { GameEngine } from '../src/game/engine';
import { renderGame } from '../src/game/renderer';

// A strict stand-in for CanvasRenderingContext2D. Real browsers throw on
// negative radii, so the stub throws too. This catches frames that would
// otherwise kill the animation loop (for example a half-closed blinking eye).
const finite = (values: number[], label: string) => {
  for (const value of values) assert(Number.isFinite(value), `${label} is not finite: ${value}`);
};

const checkColor = (value: unknown) => {
  if (typeof value !== 'string') return;
  assert(value.length > 0, 'empty paint');
  assert(!/undefined|NaN|null/.test(value), `invalid paint colour: ${value}`);
};

function makeGradient() {
  return {
    addColorStop(offset: number, color: string) {
      assert(offset >= 0 && offset <= 1, `gradient offset out of range: ${offset}`);
      checkColor(color);
    },
  };
}

class StrictContext {
  private paintFill: unknown = '#000';
  private paintStroke: unknown = '#000';
  lineWidth = 1;
  lineCap = 'butt';
  lineJoin = 'miter';
  globalAlpha = 1;
  font = '10px sans-serif';
  textAlign = 'start';
  textBaseline = 'alphabetic';
  shadowColor = 'rgba(0,0,0,0)';
  shadowBlur = 0;

  get fillStyle() { return this.paintFill; }
  set fillStyle(value: unknown) { checkColor(value); this.paintFill = value; }
  get strokeStyle() { return this.paintStroke; }
  set strokeStyle(value: unknown) { checkColor(value); this.paintStroke = value; }

  save() { assert(this.globalAlpha >= 0 && this.globalAlpha <= 1, `alpha out of range: ${this.globalAlpha}`); }
  restore() {}
  beginPath() {}
  closePath() {}
  moveTo(x: number, y: number) { finite([x, y], 'moveTo'); }
  lineTo(x: number, y: number) { finite([x, y], 'lineTo'); }
  bezierCurveTo(a: number, b: number, c: number, d: number, e: number, f: number) { finite([a, b, c, d, e, f], 'bezierCurveTo'); }
  quadraticCurveTo(a: number, b: number, c: number, d: number) { finite([a, b, c, d], 'quadraticCurveTo'); }
  arc(x: number, y: number, r: number, start: number, end: number) {
    finite([x, y, r, start, end], 'arc');
    assert(r >= 0, `arc radius is negative: ${r}`);
  }
  ellipse(x: number, y: number, rx: number, ry: number, rotation: number, start: number, end: number) {
    finite([x, y, rx, ry, rotation, start, end], 'ellipse');
    assert(rx >= 0 && ry >= 0, `ellipse radius is negative: ${rx} x ${ry}`);
  }
  rect(x: number, y: number, w: number, h: number) { finite([x, y, w, h], 'rect'); }
  roundRect(x: number, y: number, w: number, h: number, radius: number | number[]) {
    finite([x, y, w, h], 'roundRect');
    const radii = Array.isArray(radius) ? radius : [radius];
    assert(radii.every((value) => value >= 0), `roundRect radius is negative: ${String(radius)}`);
  }
  clip() {}
  fill() {}
  stroke() {}
  fillRect(x: number, y: number, w: number, h: number) { finite([x, y, w, h], 'fillRect'); }
  clearRect(x: number, y: number, w: number, h: number) { finite([x, y, w, h], 'clearRect'); }
  translate(x: number, y: number) { finite([x, y], 'translate'); }
  scale(x: number, y: number) { finite([x, y], 'scale'); }
  rotate(angle: number) { finite([angle], 'rotate'); }
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number) { finite([a, b, c, d, e, f], 'setTransform'); }
  drawImage() {}
  setLineDash() {}
  measureText() { return { width: 12 }; }
  fillText() {}
  strokeText() {}
  createLinearGradient(x0: number, y0: number, x1: number, y1: number) {
    finite([x0, y0, x1, y1], 'linear gradient');
    return makeGradient();
  }
  createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) {
    finite([x0, y0, x1, y1], 'radial gradient');
    assert(r0 >= 0 && r1 >= 0, `radial gradient radius is negative: ${r0} / ${r1}`);
    return makeGradient();
  }
}

const context = new StrictContext() as unknown as CanvasRenderingContext2D;
const moods: Mood[] = ['calm', 'focus', 'happy', 'air', 'sad', 'shock'];
let faces = 0;
for (const id of CHARACTER_IDS) {
  for (const mood of moods) {
    for (const blink of [false, true]) {
      for (const lookX of [-2.3, 0, 2.3]) {
        for (const extra of [
          {},
          { strain: 1, motion: 1, charge: 1, frozen: true },
          { strain: 0.5, motion: -1, charge: 0.5 },
        ]) {
          drawHead(context, id, { mood, lookX, lookY: blink ? 0 : 0.8, blink, time: blink ? 0 : 1.3, ...extra });
          faces++;
        }
      }
    }
  }
}
assert.equal(faces, CHARACTER_IDS.length * moods.length * 2 * 3 * 3);
console.log('PASS Every character, mood, blink and gaze draws without invalid canvas geometry');

// Full court frames at the exact moments a player blinks (visualTime ~ 0, 4.6).
const fakeCanvas = () => ({ width: 0, height: 0, getContext: () => new StrictContext() });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: fakeCanvas } });

const engine = new GameEngine(1200, 'rally', 'ai');
engine.setLook({ characters: ['milo', 'zuri'], court: 'courtyard' });
engine.start('ai');
for (const time of [0, 0.2, 4.6, 9.2]) {
  engine.visualTime = time;
  renderGame(context, engine, 1200, 520, 1, false);
}
// Neon and snow mirror the players into the court, a second draw path.
for (const court of ['neon', 'snow', 'beach'] as const) {
  engine.setLook({ court });
  for (const time of [0, 4.6]) {
    engine.visualTime = time;
    renderGame(context, engine, 1200, 520, 1, false);
  }
}
engine.setLook({ court: 'courtyard' });
engine.phase = 'playing';
engine.players[0].grounded = false;
engine.players[1].dash = 0.1;
for (const time of [0, 4.6]) {
  engine.visualTime = time;
  renderGame(context, engine, 800, 520, 2, true);
}
console.log('PASS Full court frames render at blink moments, both layouts and reduced motion');

// The reported freeze: after character select the court sat on the countdown.
// Drive the real loop — tick plus draw on every frame — and confirm it plays on.
const match = new GameEngine(1200, 'rally', 'ai');
match.setLook({ characters: ['ember', 'toru'], court: 'courtyard' });
match.start('ai');
const kickoff = { x: match.ball.x, y: match.ball.y };
let played = false;
for (let frame = 0; frame < 60 * 6; frame += 1) {
  match.tick(1 / 60);
  renderGame(context, match, 1200, 520, 1, false);
  if (match.phase === 'playing') played = true;
}
// A quick point can legitimately put the court back into a serve countdown at
// the six-second mark, so assert that play began, not the instantaneous phase.
assert(played, 'the countdown must finish instead of freezing');
assert(['playing', 'point', 'countdown'].includes(match.phase), `unexpected phase after six seconds: ${match.phase}`);
assert(match.visualTime > 5.9, `visual time should advance, got ${match.visualTime}`);
const moved = Math.abs(match.ball.x - kickoff.x) > 1 || Math.abs(match.ball.y - kickoff.y) > 1;
assert(moved || match.rally > 0, 'the ball or rally should progress once play begins');
console.log('PASS Countdown completes and the match keeps running across six simulated seconds');
