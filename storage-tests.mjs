// tests/storage.test.ts
import assert from "node:assert/strict";

// src/game/storage.ts
var RECORDS_KEY = "headspace.matches.v1";
var SETTINGS_KEY = "headspace.settings.v1";
function readRecords() {
  try {
    const value = JSON.parse(localStorage.getItem(RECORDS_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter(
      (record) => record !== null && typeof record === "object" && typeof record.id === "string" && typeof record.date === "string" && typeof record.points === "number" && Number.isFinite(record.points) && Array.isArray(record.score) && record.score.length === 2 && record.score.every((n) => typeof n === "number" && Number.isFinite(n)) && ["chill", "rally", "ace"].includes(record.difficulty) && (record.mode === void 0 || ["ai", "local", "online"].includes(record.mode)) && (record.winner === void 0 || record.winner === 0 || record.winner === 1) && typeof record.won === "boolean" && typeof record.bestRally === "number" && typeof record.seconds === "number"
    ).slice(0, 30).map((record) => ({
      ...record,
      mode: record.mode ?? "ai",
      winner: record.winner ?? (record.won ? 0 : 1)
    }));
  } catch {
    return [];
  }
}
function saveRecord(result, records) {
  const scoringSide = result.mode === "ai" ? 0 : result.winner;
  const record = {
    ...result,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: (/* @__PURE__ */ new Date()).toISOString(),
    points: result.score[scoringSide] * 100 + result.bestRally * 25 + (result.mode !== "ai" || result.won ? 1e3 : 0)
  };
  const next = [record, ...records].slice(0, 30);
  let saved2 = true;
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(next));
  } catch {
    saved2 = false;
  }
  return { records: next, saved: saved2 };
}
function readSettings() {
  try {
    const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    return {
      difficulty: ["chill", "rally", "ace"].includes(settings?.difficulty) ? settings.difficulty : "rally",
      sound: typeof settings?.sound === "boolean" ? settings.sound : true,
      mode: settings?.mode === "local" || settings?.mode === "online" ? settings.mode : "ai"
    };
  } catch {
    return { difficulty: "rally", sound: true, mode: "ai" };
  }
}
function saveSettings(difficulty, sound, mode = "ai") {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ difficulty, sound, mode }));
  } catch {
  }
}

// tests/storage.test.ts
var items = /* @__PURE__ */ new Map();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key) => items.get(key) ?? null,
  setItem: (key, value) => items.set(key, value)
} });
items.set("headspace.matches.v1", JSON.stringify([{
  id: "legacy",
  date: "2026-01-01T10:00:00.000Z",
  points: 2200,
  score: [11, 8],
  difficulty: "rally",
  bestRally: 4,
  seconds: 80,
  won: true
}]));
var old = readRecords();
assert.equal(old.length, 1);
assert.equal(old[0].mode, "ai");
assert.equal(old[0].winner, 0);
var saved = saveRecord({ mode: "local", winner: 1, won: false, score: [7, 11], difficulty: "rally", bestRally: 6, seconds: 90 }, old);
assert(saved.saved);
assert.equal(saved.records[0].points, 2250);
assert.equal(readRecords()[0].winner, 1);
assert.equal(readRecords()[0].mode, "local");
assert.equal(readRecords()[1].mode, "ai");
saveSettings("ace", false, "local");
assert.deepEqual(readSettings(), { difficulty: "ace", sound: false, mode: "local" });
items.set("headspace.settings.v1", JSON.stringify({ difficulty: "chill", sound: true }));
assert.equal(readSettings().mode, "ai");
console.log("PASS Legacy scores, local winner scoring, record persistence, and mode settings");
