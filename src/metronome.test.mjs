import test from "node:test";
import assert from "node:assert/strict";
import {
  MIN_BPM, MAX_BPM, clampBpm, subOf, SUBS, tickOffset, cleanSwing, cleanAccents, cycleLevel, tapTempo, trainerBpm, TAP_GAP_MS,
} from "./metronome.js";

test("tempo is held to the slider's range and never NaN", () => {
  assert.equal(clampBpm(5), MIN_BPM);
  assert.equal(clampBpm(999), MAX_BPM);
  assert.equal(clampBpm("abc"), 120);
  assert.equal(clampBpm(120.6), 121);
});

test("subdivisions: ticks per beat, and an unknown key falls back to beats only", () => {
  assert.deepEqual(SUBS.map((s) => s.n), [1, 2, 3, 4]);
  assert.equal(subOf("nope").n, 1);
});

test("ticks fall at even fractions of the beat, and swing only moves the off-eighth", () => {
  assert.equal(tickOffset("sixteenth", 3), 0.75);
  assert.ok(Math.abs(tickOffset("triplet", 1) - 1 / 3) < 1e-9);
  assert.equal(tickOffset("eighth", 1), 0.5);
  assert.equal(tickOffset("eighth", 1, 67), 0.67);
  assert.equal(tickOffset("eighth", 0, 67), 0);
  assert.equal(tickOffset("triplet", 1, 75), tickOffset("triplet", 1), "swing never touches triplets");
  assert.equal(cleanSwing(10), 50);
  assert.equal(cleanSwing(99), 75);
});

test("accents default to a downbeat accent and are kept when valid", () => {
  assert.deepEqual(cleanAccents(undefined, 4), [2, 1, 1, 1]);
  assert.deepEqual(cleanAccents([1, 0, 2], 5), [1, 0, 2, 1, 1]);
  assert.deepEqual(cleanAccents([2, 9, "x"], 3), [2, 1, 1], "junk becomes the default, not a crash");
  assert.deepEqual([2, 1, 0].map(cycleLevel), [1, 0, 2]);
});

test("tap tempo needs two taps, reads the average, and a long gap starts over", () => {
  let r = tapTempo([], 0);
  assert.equal(r.bpm, null);
  r = tapTempo(r.taps, 500);
  assert.equal(r.bpm, 120);
  r = tapTempo(r.taps, 1000);
  assert.equal(r.bpm, 120);
  const fresh = tapTempo(r.taps, 1000 + TAP_GAP_MS + 1);
  assert.equal(fresh.bpm, null, "a pause of more than two seconds is a new run");
  assert.equal(fresh.taps.length, 1);
});

test("tap tempo keeps only the last few taps, so one early slip stops mattering", () => {
  let taps = [];
  let bpm = null;
  const times = [0, 900, 1400, 1900, 2400, 2900, 3400, 3900];
  for (const t of times) ({ taps, bpm } = tapTempo(taps, t));
  assert.equal(taps.length, 6);
  assert.equal(bpm, 120);
});

test("trainer raises on schedule, stops at the target, and works downward too", () => {
  const up = { start: 80, target: 100, step: 5, everyBars: 4 };
  assert.equal(trainerBpm(up, 0), 80);
  assert.equal(trainerBpm(up, 3), 80);
  assert.equal(trainerBpm(up, 4), 85);
  assert.equal(trainerBpm(up, 16), 100);
  assert.equal(trainerBpm(up, 400), 100, "never past the target");
  const down = { start: 120, target: 100, step: 10, everyBars: 2 };
  assert.equal(trainerBpm(down, 2), 110);
  assert.equal(trainerBpm(down, 40), 100);
});
