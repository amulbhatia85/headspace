import { isCharacterId, type CharacterId } from './characters';
import { isCourtId, type CourtId } from './courts';
import { isHelmetChoice, type HelmetChoice } from './helmets';
import { isPowerId, type PowerId } from './powers';
import type { Difficulty, MatchMode, MatchResult } from './engine';

export interface MatchRecord extends MatchResult {
  id: string;
  date: string;
  points: number;
}

const RECORDS_KEY = 'headspace.matches.v1';
const SETTINGS_KEY = 'headspace.settings.v1';

export function readRecords(): MatchRecord[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(RECORDS_KEY) || '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((record): record is MatchRecord =>
      record !== null && typeof record === 'object' &&
      typeof record.id === 'string' && typeof record.date === 'string' &&
      typeof record.points === 'number' && Number.isFinite(record.points) &&
      Array.isArray(record.score) && record.score.length === 2 && record.score.every((n: unknown) => typeof n === 'number' && Number.isFinite(n)) &&
      ['chill', 'rally', 'ace'].includes(record.difficulty) &&
      (record.mode === undefined || ['ai', 'local', 'online'].includes(record.mode)) &&
      (record.winner === undefined || record.winner === 0 || record.winner === 1) &&
      typeof record.won === 'boolean' && typeof record.bestRally === 'number' && typeof record.seconds === 'number',
    ).slice(0, 30).map((record) => ({
      ...record,
      mode: record.mode ?? 'ai',
      winner: record.winner ?? (record.won ? 0 : 1),
    }));
  } catch { return []; }
}

export function saveRecord(result: MatchResult, records: MatchRecord[]) {
  const scoringSide = result.mode === 'ai' ? 0 : result.winner;
  const record: MatchRecord = {
    ...result,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: new Date().toISOString(),
    points: result.score[scoringSide] * 100 + result.bestRally * 25 + (result.mode !== 'ai' || result.won ? 1000 : 0),
  };
  const next = [record, ...records].slice(0, 30);
  let saved = true;
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(next)); } catch { saved = false; }
  return { records: next, saved };
}

export function readSettings(): { difficulty: Difficulty; sound: boolean; mode: MatchMode } {
  try {
    const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    return {
      difficulty: ['chill', 'rally', 'ace'].includes(settings?.difficulty) ? settings.difficulty : 'rally',
      sound: typeof settings?.sound === 'boolean' ? settings.sound : true,
      mode: settings?.mode === 'local' || settings?.mode === 'online' ? settings.mode : 'ai',
    };
  } catch { return { difficulty: 'rally', sound: true, mode: 'ai' }; }
}

export function saveSettings(difficulty: Difficulty, sound: boolean, mode: MatchMode = 'ai') {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ difficulty, sound, mode })); } catch { /* Settings can remain session-only. */ }
}

const PROFILE_KEY = 'headspace.profile.v1';

export function readProfileName(): string {
  try {
    const profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
    return typeof profile?.name === 'string' ? profile.name.slice(0, 16) : '';
  } catch { return ''; }
}

export function saveProfileName(name: string) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: name.slice(0, 16) })); } catch { /* Profile can remain session-only. */ }
}

const POWERS_KEY = 'headspace.powers.v1';

export interface PowerSettings { on: boolean; picks: [PowerId, PowerId] }

export function readPowers(): PowerSettings {
  try {
    const value = JSON.parse(localStorage.getItem(POWERS_KEY) || '{}');
    const pick = (index: number, fallback: PowerId): PowerId => isPowerId(value?.picks?.[index]) ? value.picks[index] : fallback;
    return { on: value?.on !== false, picks: [pick(0, 'fire'), pick(1, 'freeze')] };
  } catch { return { on: true, picks: ['fire', 'freeze'] }; }
}

export function savePowers(powers: PowerSettings) {
  try { localStorage.setItem(POWERS_KEY, JSON.stringify(powers)); } catch { /* Powers can remain session-only. */ }
}

const LOOK_KEY = 'headspace.look.v1';

export interface LookSettings { characters: [CharacterId, CharacterId]; helmets: [HelmetChoice, HelmetChoice]; court: CourtId; music: boolean }

export function readLook(): LookSettings {
  try {
    const value = JSON.parse(localStorage.getItem(LOOK_KEY) || '{}');
    const pick = (index: number, fallback: CharacterId): CharacterId => isCharacterId(value?.characters?.[index]) ? value.characters[index] : fallback;
    const helmet = (index: number): HelmetChoice => isHelmetChoice(value?.helmets?.[index]) ? value.helmets[index] : 'none';
    return { characters: [pick(0, 'milo'), pick(1, 'ember')], helmets: [helmet(0), helmet(1)], court: isCourtId(value?.court) ? value.court : 'courtyard', music: value?.music !== false };
  } catch { return { characters: ['milo', 'ember'], helmets: ['none', 'none'], court: 'courtyard', music: true }; }
}

export function saveLook(look: LookSettings) {
  try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch { /* Looks can remain session-only. */ }
}

export function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}