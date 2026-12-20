import assert from 'node:assert/strict';
import { readRecords, saveRecord, readSettings, saveSettings } from '../src/game/storage';

const items = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => items.set(key, value),
} });

items.set('headspace.matches.v1', JSON.stringify([{
  id: 'legacy', date: '2026-01-01T10:00:00.000Z', points: 2200,
  score: [11, 8], difficulty: 'rally', bestRally: 4, seconds: 80, won: true,
}]));
const old = readRecords();
assert.equal(old.length, 1);
assert.equal(old[0].mode, 'ai');
assert.equal(old[0].winner, 0);

const saved = saveRecord({ mode: 'local', winner: 1, won: false, score: [7, 11], difficulty: 'rally', bestRally: 6, seconds: 90 }, old);
assert(saved.saved);
assert.equal(saved.records[0].points, 2250);
assert.equal(readRecords()[0].winner, 1);
assert.equal(readRecords()[0].mode, 'local');
assert.equal(readRecords()[1].mode, 'ai');

saveSettings('ace', false, 'local');
assert.deepEqual(readSettings(), { difficulty: 'ace', sound: false, mode: 'local' });
items.set('headspace.settings.v1', JSON.stringify({ difficulty: 'chill', sound: true }));
assert.equal(readSettings().mode, 'ai');
console.log('PASS Legacy scores, local winner scoring, record persistence, and mode settings');