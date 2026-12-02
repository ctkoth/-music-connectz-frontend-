import { test } from "node:test";
import assert from "node:assert/strict";
import { clampPitch, pitchText, stepPitch } from "./pitchSteps.js";

test("semitone arrows move by one and stop at the tier's range", () => {
  assert.equal(stepPitch(0, 1, "semi", 3), 1);
  assert.equal(stepPitch(-1, -1, "semi", 3), -2);
  assert.equal(stepPitch(3, 1, "semi", 3), 3);
  assert.equal(stepPitch(-3, -1, "semi", 3), -3);
});

test("major steps through the notes of a major scale, up and down", () => {
  const up = []; let n = 0;
  for (let i = 0; i < 7; i++) { n = stepPitch(n, 1, "major", 12); up.push(n); }
  assert.deepEqual(up, [2, 4, 5, 7, 9, 11, 12]);
  assert.equal(stepPitch(0, -1, "major", 12), -1);      // the leading tone below
  assert.equal(stepPitch(-1, -1, "major", 12), -3);
});

test("minor steps through the natural minor", () => {
  const up = []; let n = 0;
  for (let i = 0; i < 7; i++) { n = stepPitch(n, 1, "minor", 12); up.push(n); }
  assert.deepEqual(up, [2, 3, 5, 7, 8, 10, 12]);
  assert.equal(stepPitch(0, -1, "minor", 12), -2);
});

test("from a pitch outside the scale the next press lands on the nearest scale note beyond it", () => {
  assert.equal(stepPitch(1, 1, "major", 12), 2);
  assert.equal(stepPitch(1, -1, "major", 12), 0);
});

test("a scale step never leaves the range, and never wraps", () => {
  assert.equal(stepPitch(2, 1, "major", 3), 2);   // +4 is out of a ±3 tier, so it stays at +2
  assert.equal(stepPitch(12, 1, "major", 12), 12);
  assert.equal(stepPitch(-12, -1, "minor", 12), -12);
});

test("typed numbers keep their hundredths, are clamped, and junk means no change", () => {
  assert.equal(clampPitch("5", 6), 5);
  assert.equal(clampPitch("0.9", 6), 0.9);
  assert.equal(clampPitch("0,9", 6), 0.9);              // a decimal comma is a decimal
  assert.equal(clampPitch(2.6, 6), 2.6);
  assert.equal(clampPitch(2.346, 6), 2.35);
  assert.equal(clampPitch(40, 6), 6);
  assert.equal(clampPitch(-40, 6), -6);
  assert.equal(clampPitch("", 6, 2), 2);          // an empty box is "no change", not a quiet reset to 0
  assert.equal(clampPitch("abc", 6, 2), 2);
  assert.equal(clampPitch(undefined, 6, 4), 4);
});

test("the sign is always written", () => {
  assert.equal(pitchText(2), "+2");
  assert.equal(pitchText(-2), "-2");
  assert.equal(pitchText(0), "0");
});

test("fine arrows move a tenth, and only in semitone mode", () => {
  assert.equal(stepPitch(0, 1, "semi", 12, true), 0.1);
  assert.equal(stepPitch(0.8, 1, "semi", 12, true), 0.9);
  assert.equal(stepPitch(0.9, 1, "semi", 12, true), 1);
  assert.equal(stepPitch(0.1, -1, "semi", 12, true), 0);
  assert.equal(stepPitch(0, 1, "major", 12, true), 2);   // a scale has no notes between its notes
});

test("from between two semitones a scale step still lands on a scale note on the far side", () => {
  assert.equal(stepPitch(0.9, 1, "major", 12), 2);
  assert.equal(stepPitch(0.9, -1, "major", 12), 0);
  assert.equal(stepPitch(-0.9, -1, "major", 12), -1);
  assert.equal(stepPitch(-0.9, 1, "major", 12), 0);
});

test("decimals read cleanly", () => {
  assert.equal(pitchText(0.9), "+0.9");
  assert.equal(pitchText(-0.9), "-0.9");
  assert.equal(pitchText(1.2000000001), "+1.2");
});

import { fineCap, fineOk } from "./pitchSteps.js";
test("parts of a semitone are capped by tier tenths; whole semitones never are", () => {
  assert.equal(fineCap(3), 0.3); assert.equal(fineCap(12), 1.2); assert.equal(fineCap(null), Infinity); assert.equal(fineCap(undefined), 0.3);
  assert.equal(fineOk(0.3, 0.3), true); assert.equal(fineOk(0.9, 0.6), false); assert.equal(fineOk(-1.2, 1.2), true);
  assert.equal(fineOk(5, 0.3), true); assert.equal(fineOk(3.5, 1.2), false); assert.equal(fineOk(0.9, Infinity), true);
});
