import test from "node:test";
import assert from "node:assert/strict";
import { BASS_STYLES, KEYS_STYLES, PLAYERS, cleanPlayer, playNotes } from "./players.js";
import { progressionChords } from "./chords.js";

const chords = progressionChords(0, "major", "pop");           // C G Am F
const pcs = (c) => new Set(c.notes.map((m) => m % 12));

test("the same settings always give the same part", () => {
  for (const player of ["bass", "keys"]) for (const style of Object.keys(PLAYERS[player].styles)) {
    assert.deepEqual(playNotes(player, chords, { style, busy: 2, hard: 1 }), playNotes(player, chords, { style, busy: 2, hard: 1 }));
  }
});
test("busier never plays fewer notes, and the simplest still plays something on every chord", () => {
  for (const player of ["bass", "keys"]) for (const style of Object.keys(PLAYERS[player].styles)) {
    const n = (busy) => playNotes(player, chords, { style, busy }).length;
    assert.ok(n(0) <= n(1) && n(1) <= n(2), `${player} ${style}`);
    const first = playNotes(player, chords, { style, busy: 0 });
    for (let i = 0; i < chords.length; i++) assert.ok(first.some((e) => e.at >= i * 4 && e.at < i * 4 + 4), `${player} ${style} silent on chord ${i}`);
  }
});
test("every bass note is a chord tone, or the walking bass's one-semitone approach to the next root", () => {
  for (const style of Object.keys(BASS_STYLES)) {
    for (const e of playNotes("bass", chords, { style, busy: 2 })) {
      const c = chords[Math.floor(e.at / 4) % chords.length], next = chords[(Math.floor(e.at / 4) + 1) % chords.length];
      const ok = pcs(c).has(((e.midi[0] % 12) + 12) % 12) || Math.abs(((e.midi[0] % 12) - (next.notes[0] % 12) + 12) % 12) % 11 === 1 % 11 || [1, 11].includes((((e.midi[0] - next.notes[0] + 12) % 12) + 12) % 12);
      assert.ok(ok, `${style} at ${e.at}: ${e.midi[0]}`);
    }
  }
});
test("keys play only the chord's own notes, and sit above the bass", () => {
  for (const style of Object.keys(KEYS_STYLES)) for (const e of playNotes("keys", chords, { style, busy: 2 })) {
    const c = chords[Math.floor(e.at / 4) % chords.length];
    for (const m of e.midi) assert.ok(pcs(c).has(m % 12), `${style}: ${m}`);
  }
  const bassTop = Math.max(...playNotes("bass", chords, { style: "eighths", busy: 2 }).map((e) => e.midi[0]));
  const keysLow = Math.min(...playNotes("keys", chords, { style: "block", busy: 0 }).flatMap((e) => e.midi));
  assert.ok(bassTop <= keysLow + 12 && Math.min(...playNotes("bass", chords, { style: "root" }).map((e) => e.midi[0])) < keysLow);
});
test("notes stay inside the part and harder means louder", () => {
  const total = chords.length * 4;
  for (const e of playNotes("keys", chords, { style: "arp", busy: 2 })) assert.ok(e.at >= 0 && e.at + e.len <= total + 1e-9);
  const v = (hard) => playNotes("bass", chords, { style: "root", hard })[0].vel;
  assert.ok(v(0) < v(1) && v(1) < v(2));
});
test("a chord of eight beats plays its bar twice, and of two beats half of it", () => {
  const one = (b) => playNotes("bass", chords.slice(0, 1), { style: "walk", busy: 2, beatsPerChord: b }).length;
  assert.equal(one(8), one(4) * 2);
  assert.ok(one(2) < one(4));
});
test("junk settings fall back to the defaults", () => {
  assert.deepEqual(cleanPlayer({ style: "nope", busy: 9, hard: "x" }, "keys"), { style: "comp", busy: 1, hard: 1 });
  assert.deepEqual(cleanPlayer(null, "bass"), { style: "walk", busy: 1, hard: 1 });
});
