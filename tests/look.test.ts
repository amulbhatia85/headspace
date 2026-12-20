import assert from 'node:assert/strict';
import { CHARACTER_IDS, CHARACTERS } from '../src/game/characters';
import { COURT_IDS, COURTS } from '../src/game/courts';
import { existsSync } from 'node:fs';
import { HELMET_IDS, HELMETS, type HelmetChoice } from '../src/game/helmets';
import { GameEngine } from '../src/game/engine';
import { createRemoteState, NetworkSession } from '../src/game/network';
import { POWERS } from '../src/game/powers';
import { readLook, saveLook } from '../src/game/storage';

const items = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => items.set(key, value),
} });

for (const id of CHARACTER_IDS) assert(CHARACTERS[id].id === id && POWERS[CHARACTERS[id].power]);
for (const id of COURT_IDS) assert(COURTS[id].id === id && COURTS[id].music.arp.length === 8);
assert.equal(new Set(CHARACTER_IDS.map((id) => CHARACTERS[id].power)).size, 6);
console.log('PASS Every character and court is complete, and all six powers are represented');

for (const id of CHARACTER_IDS) for (const part of ['', '-full', '-body']) assert(existsSync(`public/characters/${id}${part}.webp`), `${id}${part}`);
for (const id of HELMET_IDS) for (const part of ['', '-full']) assert(HELMETS[id].id === id && existsSync(`public/characters/helm-${id}${part}.webp`), `helm-${id}${part}`);
console.log('PASS Every character and helmet has its artwork');

// Same inputs, every look: the simulation must not move by a pixel.
const random = Math.random;
Math.random = () => 0.5;
const play = (character: typeof CHARACTER_IDS[number], court: typeof COURT_IDS[number], helmet: HelmetChoice = 'none') => {
  const engine = new GameEngine();
  engine.setLook({ characters: [character, character], helmets: [helmet, helmet], court });
  engine.start('local');
  for (let frame = 0; frame < 60 * 12; frame++) engine.tick(1 / 60);
  return JSON.stringify([engine.ball, engine.score, engine.players]);
};
const base = play('milo', 'courtyard');
for (const id of CHARACTER_IDS) assert.equal(play(id, 'courtyard'), base);
for (const id of COURT_IDS) assert.equal(play('bolt', id), base);
for (const id of HELMET_IDS) assert.equal(play('milo', 'courtyard', id), base);
Math.random = random;
console.log('PASS Characters and courts never change the physics');

const rivals = new Set<string>();
const worn = new Set<string>();
for (let i = 0; i < 300; i++) {
  const engine = new GameEngine();
  engine.setLook({ characters: ['zuri', 'milo'], helmets: ['oni', 'none'] });
  engine.start('ai');
  assert.notEqual(engine.characters[1], 'zuri');
  assert.equal(engine.powers[1], CHARACTERS[engine.characters[1]].power);
  rivals.add(engine.characters[1]);
  worn.add(engine.helmets[1]);
  assert.equal(engine.helmets[0], 'oni');
}
assert.equal(rivals.size, CHARACTER_IDS.length - 1);
assert(worn.has('none') && worn.size > 6 && !worn.has('oni'));
console.log('PASS The bot arrives as a different character with their signature power');

const events: any[] = [];
const session: any = new NetworkSession({ onInfo: () => {}, onEvent: (event) => events.push(event) });
session.info = { ...session.info, role: 'guest', status: 'connected' };
const host = new GameEngine();
host.setLook({ characters: ['tara', 'moss'], helmets: ['oni', 'shark'], court: 'neon' });
host.start('online');
const guest = new GameEngine();
guest.start('online');
guest.replication = true;
session.receive({ type: 'state', state: JSON.parse(JSON.stringify(createRemoteState(host))) });
guest.applyRemoteState(events.pop().state);
assert.deepEqual(guest.snapshot.characters, ['tara', 'moss']);
assert.deepEqual(guest.snapshot.helmets, ['oni', 'shark']);
assert.equal(guest.snapshot.court, 'neon');
session.receive({ type: 'state', state: { ...JSON.parse(JSON.stringify(createRemoteState(host))), characters: ['x', null], helmets: ['crown'], court: 'moon' } });
const { state } = events.pop();
assert.deepEqual(state.characters, ['milo', 'milo']);
assert.deepEqual(state.helmets, ['none', 'none']);
assert.equal(state.court, 'courtyard');
console.log('PASS Online guests see the host court and both characters, and bad values are cleaned');

saveLook({ characters: ['bodo', 'toru'], helmets: ['none', 'titan'], court: 'snow', music: false });
assert.deepEqual(readLook(), { characters: ['bodo', 'toru'], helmets: ['none', 'titan'], court: 'snow', music: false });
items.set('headspace.look.v1', '{"characters":["?"],"court":4}');
assert.deepEqual(readLook(), { characters: ['milo', 'ember'], helmets: ['none', 'none'], court: 'courtyard', music: true });
console.log('PASS Choices are saved, and damaged settings fall back safely');
