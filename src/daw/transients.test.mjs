import test from "node:test";
import assert from "node:assert/strict";
import { findTransients, nextMark, parseSpot, transientsInRegion } from "./transients.js";

const RATE = 44100;
function hits(times, secs = 3, { floor = 0 } = {}) {
  const x = new Float32Array(Math.round(secs * RATE));
  for (let i = 0; i < x.length; i++) x[i] = floor * Math.sin(i * 0.05);
  for (const t of times) {
    const s = Math.round(t * RATE);
    for (let i = 0; i < 4000 && s + i < x.length; i++) x[s + i] += Math.sin(i * 0.4) * Math.exp(-i / 700) * 0.8;   // a decaying burst, a plucked hit
  }
  return x;
}

test("finds hits in silence, to within a few milliseconds of where they start", () => {
  const found = findTransients([hits([0.5, 1.2, 2.0])], RATE);
  assert.equal(found.length, 3);
  [0.5, 1.2, 2.0].forEach((t, i) => assert.ok(Math.abs(found[i] - t) < 0.03, `${found[i]} vs ${t}`));
});

test("finds the hits on top of a quiet bed, and finds none in a steady tone or silence", () => {
  assert.equal(findTransients([hits([0.7, 1.6], 3, { floor: 0.02 })], RATE).length, 2);
  const steady = new Float32Array(3 * RATE).map((_, i) => Math.sin(i * 0.05) * 0.5);
  assert.equal(findTransients([steady], RATE).length, 0);
  assert.equal(findTransients([new Float32Array(3 * RATE)], RATE).length, 0);
});

test("two hits closer than the minimum gap count once; a short clip is just empty", () => {
  assert.equal(findTransients([hits([1.0, 1.02])], RATE).length, 1);
  assert.deepEqual(findTransients([new Float32Array(100)], RATE), []);
});

test("a clip's transients are the source times inside it, moved to where the clip plays", () => {
  const region = { at: 10, in: 1, out: 3 };
  assert.deepEqual(transientsInRegion([0.5, 1.5, 2.5, 3.5], region), [10.5, 11.5]);
});

test("next and previous mark", () => {
  const marks = [1, 2, 3];
  assert.equal(nextMark(marks, 1.5, 1), 2);
  assert.equal(nextMark(marks, 1.5, -1), 1);
  assert.equal(nextMark(marks, 3, 1), null);
  assert.equal(nextMark(marks, 1, -1), null);
  assert.equal(nextMark(marks, 2, 1), 3);        // standing ON a mark moves to the next, not to itself
});

test("Spot reads seconds, minutes:seconds and bar|beat|tick, and refuses nonsense", () => {
  assert.equal(parseSpot("12.5"), 12.5);
  assert.equal(parseSpot("12,5"), 12.5);
  assert.equal(parseSpot("1:23.4"), 83.4);
  assert.equal(parseSpot("1|1"), 0);
  assert.equal(parseSpot("2|1", { bpm: 120, meter: 4 }), 2);          // one bar of 4/4 at 120 BPM
  assert.equal(parseSpot("3|2|480", { bpm: 120, meter: 4 }), 4.75);   // bar 3 beat 2, half a beat in
  assert.equal(parseSpot("0|1"), null);
  assert.equal(parseSpot("abc"), null);
  assert.equal(parseSpot("-3"), null);
  assert.equal(parseSpot("1:75"), null);
  assert.equal(parseSpot(""), null);
});
