import test from "node:test";
import assert from "node:assert/strict";
import { eventsFromTaps, stripChords, totalBeats, withLengths } from "./strips.js";

test("seven strips, the chords of the key in order", () => {
  const s = stripChords(0, "major");
  assert.deepEqual(s.map((c) => c.name), ["C", "Dm", "Em", "F", "G", "Am", "B°"]);
  assert.equal(stripChords(0, "nope").length, 7);
  assert.deepEqual(stripChords(9, "minor").map((c) => c.name).slice(0, 3), ["Am", "B°", "C"]);
});
test("taps snap to the beat, and two taps on one beat are one chord", () => {
  const ev = eventsFromTaps([{ ms: 20, degree: 1 }, { ms: 1010, degree: 5 }, { ms: 1990, degree: 6 }, { ms: 2040, degree: 4 }], { bpm: 120, startMs: 0 });
  assert.deepEqual(ev, [{ at: 0, degree: 1 }, { at: 2, degree: 5 }, { at: 4, degree: 4 }]);
});
test("junk taps are ignored, and a tap before the start lands on the first beat", () => {
  const ev = eventsFromTaps([{ ms: -500, degree: 3 }, { ms: 100, degree: 9 }, null, { ms: NaN, degree: 1 }], { bpm: 100, startMs: 0 });
  assert.deepEqual(ev, [{ at: 0, degree: 3 }]);
  assert.deepEqual(eventsFromTaps([{ ms: 0, degree: 1 }], { bpm: 0 }), []);
});
test("a chord lasts until the next, the last to the end of its bar, and the take rounds up to a bar", () => {
  const ev = withLengths([{ at: 0, degree: 1 }, { at: 3, degree: 5 }, { at: 5, degree: 6 }]);
  assert.deepEqual(ev.map((e) => e.len), [3, 2, 3]);
  assert.equal(totalBeats(ev), 8);
  assert.equal(totalBeats([]), 0);
  assert.equal(withLengths([{ at: 3, degree: 1 }])[0].len, 1);
});
