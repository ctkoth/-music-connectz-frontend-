import test from "node:test";
import assert from "node:assert/strict";
import { tuneVerdict } from "./tuning.js";
import { scaleNotes, diatonicChords, noteFreq } from "./scales.js";

test("a positive cents reading is SHARP and says to bring it down; negative is FLAT and says up", () => {
  assert.deepEqual(tuneVerdict(12), { state: "sharp", cents: 12, text: "12 cents sharp", action: "Bring it down" });
  assert.deepEqual(tuneVerdict(-12), { state: "flat", cents: 12, text: "12 cents flat", action: "Bring it up" });
});
test("within five cents is in tune, and no reading is no verdict", () => {
  assert.equal(tuneVerdict(5).state, "in");
  assert.equal(tuneVerdict(-5).state, "in");
  assert.equal(tuneVerdict(6).state, "sharp");
  assert.equal(tuneVerdict(null), null);
  assert.equal(tuneVerdict(NaN), null);
});
test("scales spell the notes a musician expects", () => {
  assert.deepEqual(scaleNotes("C", "major"), ["C", "D", "E", "F", "G", "A", "B"]);
  assert.deepEqual(scaleNotes("A", "minor"), ["A", "B", "C", "D", "E", "F", "G"]);
  assert.deepEqual(scaleNotes("G", "majorPent"), ["G", "A", "B", "D", "E"]);
  assert.deepEqual(scaleNotes("E", "minorPent"), ["E", "G", "A", "B", "D"]);
  assert.deepEqual(scaleNotes("Z", "major"), []);
  assert.deepEqual(scaleNotes("C", "nope"), []);
});
test("the chords of a key are the ones every musician knows", () => {
  assert.deepEqual(diatonicChords("C", "major"), ["C", "Dm", "Em", "F", "G", "Am", "B°"]);
  assert.deepEqual(diatonicChords("A", "minor"), ["Am", "B°", "C", "Dm", "Em", "F", "G"]);
  assert.deepEqual(diatonicChords("C", "blues"), []);
});
test("A4 is 440 and an octave up doubles it", () => {
  assert.equal(noteFreq("A", 4), 440);
  assert.equal(noteFreq("A", 5), 880);
  assert.equal(noteFreq("Q"), null);
});

import { stringFreq, centsFrom, nearestString, clampA4, INSTRUMENTS, tuningOf, detectorFloorHz } from "./tuning.js";

test("note names become the right frequencies, and A4 moves every one", () => {
  assert.ok(Math.abs(stringFreq("A4") - 440) < 1e-9);
  assert.ok(Math.abs(stringFreq("E2") - 82.407) < 0.01);
  assert.ok(Math.abs(stringFreq("E1") - 41.203) < 0.01);
  assert.ok(Math.abs(stringFreq("A4", 432) - 432) < 1e-9);
  assert.ok(Math.abs(stringFreq("A5", 432) - 864) < 1e-9);
  assert.equal(stringFreq("H9"), null);
  assert.equal(clampA4(300), 415);
  assert.equal(clampA4(500), 466);
  assert.equal(clampA4("x"), 440);
});

test("cents are signed like the tuner's own: above is sharp", () => {
  assert.ok(Math.abs(centsFrom(440 * Math.pow(2, 10 / 1200), 440) - 10) < 1e-9);
  assert.ok(centsFrom(430, 440) < 0);
  assert.equal(centsFrom(0, 440), null);
});

test("the nearest string is judged in cents, so low and high strings are treated alike", () => {
  const std = tuningOf("guitar", "standard").notes.map((n) => stringFreq(n));
  assert.equal(nearestString(stringFreq("A2") * 1.01, std), 1);
  assert.equal(nearestString(stringFreq("E4") * 0.99, std), 5);
  assert.equal(nearestString(0, std), null);
  assert.equal(nearestString(100, []), null);
});

test("every tuning is a real list of note names, and the common ones are right", () => {
  for (const [k, inst] of Object.entries(INSTRUMENTS)) {
    for (const t of inst.tunings) {
      for (const n of t.notes) assert.ok(stringFreq(n) > 0, `${k} ${t.key}: ${n} is not a note`);
    }
  }
  assert.deepEqual(tuningOf("guitar", "dropd").notes, ["D2", "A2", "D3", "G3", "B3", "E4"]);
  assert.equal(tuningOf("bass", "five").notes[0], "B0");
  assert.equal(tuningOf("guitar", "nope").key, "standard", "an unknown tuning falls back");
  assert.equal(tuningOf("zither", "x").notes.length, 6, "an unknown instrument falls back to guitar");
});

test("the detector floor reaches a bass's low string, which 55 Hz never could", () => {
  assert.ok(detectorFloorHz(tuningOf("bass", "standard").notes) < stringFreq("E1"));
  assert.ok(detectorFloorHz(tuningOf("bass", "five").notes) < stringFreq("B0"));
  assert.equal(detectorFloorHz(tuningOf("guitar", "standard").notes) <= 55, true);
  assert.equal(detectorFloorHz([]), 55);
});
