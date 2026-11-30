import test from "node:test";
import assert from "node:assert/strict";
import { beatInfo, cleanTempo, positionAt, removeTempoAt, setTempoAt, snapToGrid, timeAt, timeToBeats, beatsToTime, tempoAt } from "./tempoMap.js";

const base = { bpm: 120, meter: 4 };                        // a beat is 0.5 s, a bar is 2 s

test("with no changes it is the single tempo it always was", () => {
  assert.equal(timeAt(base, 3), 4);                          // bar 3 starts after two 2 s bars
  assert.deepEqual(positionAt(base, 4.75), { bar: 3, beat: 2, tick: 480, bpm: 120, meter: 4 });
  assert.equal(snapToGrid(base, 0.62, 1), 0.5);
});

test("a tempo change at a bar moves every bar line after it, and times round-trip", () => {
  const s = setTempoAt(base, 3, 60, 4);                      // from bar 3 a beat is 1 s: a bar is 4 s
  assert.equal(timeAt(s, 3), 4); assert.equal(timeAt(s, 4), 8);
  assert.deepEqual(tempoAt(s, 5), { bpm: 60, meter: 4 });
  assert.equal(positionAt(s, 6).bar, 3); assert.equal(positionAt(s, 6).beat, 3);   // 2 s into bar 3, a beat a second
  assert.equal(positionAt(s, 8).bar, 4);
  for (const t of [0, 1.3, 4, 5.7, 12.25]) assert.ok(Math.abs(beatsToTime(s, timeToBeats(s, t)) - t) < 1e-9);
});

test("a meter change moves where the next bar starts, and the click accents the first beat of each bar", () => {
  const s = setTempoAt(base, 2, 120, 3);                     // bar 1 is 4 beats, then 3 beats a bar
  assert.equal(timeAt(s, 2), 2); assert.equal(timeAt(s, 3), 3.5);
  assert.equal(beatInfo(s, 4).accent, true);                  // beat index 4 = bar 2 beat 1
  assert.equal(beatInfo(s, 5).accent, false);
  assert.equal(beatInfo(s, 7).accent, true);                  // 4 + 3 = bar 3
});

test("snapping follows the map: a grid line is a beat in the section it is in", () => {
  const s = setTempoAt(base, 2, 60, 4);                       // after 2 s a beat is 1 s
  assert.equal(snapToGrid(s, 3.4, 1), 3);
  assert.equal(snapToGrid(s, 3.6, 1), 4);
});

test("a stored map is repaired: sorted, one a bar, in range, junk dropped, bar 1 is the opening tempo", () => {
  assert.deepEqual(cleanTempo([{ bar: 5, bpm: 500, meter: 40 }, { bar: 3, bpm: 90 }, { bar: 3, bpm: 99 }, { bar: 1, bpm: 80 }, { bar: "x" }, null]),
    [{ bar: 3, bpm: 90, meter: 4 }, { bar: 5, bpm: 300, meter: 12 }]);
  const o = setTempoAt(base, 1, 100, 3);
  assert.deepEqual([o.bpm, o.meter, o.tempo], [100, 3, undefined]);
  assert.deepEqual(removeTempoAt(setTempoAt(base, 4, 90, 4), 4).tempo, []);
});
