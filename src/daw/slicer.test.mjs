import test from "node:test";
import assert from "node:assert/strict";
import { cleanSeq, emptySeq, equalBounds, hitBounds, originalOrder, renderSequence, reverseOrder, shuffled, speedFor, toSlices } from "./slicer.js";

const RATE = 8000;
// four 0.25 s "notes", each a different constant level, so a slice is recognisable in the output
const loop = () => { const ch = new Float32Array(RATE); for (let i = 0; i < RATE; i++) ch[i] = 0.2 * (1 + Math.floor(i / (RATE / 4))); return [ch]; };

test("equal parts cover the recording exactly, and never more than 16", () => {
  const b = equalBounds(2, 4);
  assert.deepEqual(b, [0, 0.5, 1, 1.5, 2]);
  assert.equal(equalBounds(2, 99).length, 17);
  assert.equal(equalBounds(2, 0).length, 2);
  assert.deepEqual(toSlices(b).map((s) => s.end - s.start), [0.5, 0.5, 0.5, 0.5]);
});

test("hits give cuts, a silent recording gives one whole slice, and never more than 16", () => {
  const ch = new Float32Array(RATE * 8);
  for (let n = 0; n < 40; n++) for (let i = 0; i < 400; i++) ch[Math.round(n * 0.18 * RATE) + i] = 0.9 * Math.exp(-i / 80) * Math.sin(i * 0.4);
  const b = hitBounds([ch], RATE);
  assert.ok(b.length - 1 <= 16 && b.length - 1 >= 2, `slices: ${b.length - 1}`);
  assert.equal(b[0], 0); assert.equal(b.at(-1), 8);
  assert.deepEqual(hitBounds([new Float32Array(RATE)], RATE), [0, 1]);
});

test("original order puts each slice where it started; reverse is the same steps backwards; junk steps are rests", () => {
  assert.deepEqual(originalOrder(4).map((v, i) => (v >= 0 ? i : null)).filter((x) => x != null), [0, 4, 8, 12]);
  assert.deepEqual(originalOrder(4).filter((v) => v >= 0), [0, 1, 2, 3]);
  assert.deepEqual(reverseOrder(4).filter((v) => v >= 0), [3, 2, 1, 0]);
  const c = cleanSeq([0, 1, 9, "x", -3, 2.4], 4);
  assert.equal(c.length, 16);
  assert.deepEqual(c.slice(0, 6), [0, 1, -1, -1, -1, 2]);
});

test("a shuffle moves slices between the same steps and never invents or drops one", () => {
  const s = originalOrder(8);
  const sh = shuffled(s, 7);
  assert.deepEqual(sh.map((v) => v >= 0), s.map((v) => v >= 0));
  assert.deepEqual([...sh.filter((v) => v >= 0)].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(shuffled(s, 7), sh, "same seed, same shuffle");
  assert.notDeepEqual(shuffled(s, 7), shuffled(s, 8));
});

test("the original order at the source's own tempo rebuilds the loop (one bar = one second at 240 bpm)", () => {
  const ch = loop();
  const slices = toSlices(equalBounds(1, 4));
  const out = renderSequence(ch, RATE, slices, originalOrder(4), { bpm: 240, bars: 1, cut: true, speed: 1 });
  assert.equal(out[0].length, RATE);
  for (let q = 0; q < 4; q++) {
    const mid = out[0][Math.round((q + 0.5) * RATE / 4)];
    assert.ok(Math.abs(mid - 0.2 * (1 + q)) < 1e-3, `quarter ${q}: ${mid}`);
  }
});

test("reversed order plays the last note first; a rest is silence", () => {
  const out = renderSequence(loop(), RATE, toSlices(equalBounds(1, 4)), reverseOrder(4), { bpm: 240, bars: 1 });
  assert.ok(Math.abs(out[0][Math.round(0.125 * RATE)] - 0.8) < 1e-3);
  const one = emptySeq(); one[0] = 0;
  const lone = renderSequence(loop(), RATE, toSlices(equalBounds(1, 4)), one, { bpm: 240, bars: 1, cut: false });
  assert.ok(Math.abs(lone[0][Math.round(0.1 * RATE)] - 0.2) < 1e-3);
  assert.equal(lone[0][Math.round(0.6 * RATE)], 0);
});

test("cut stops a slice at the next step; without it the slice rings to its end", () => {
  const seq = emptySeq(); seq[0] = 0; seq[1] = 1;     // at 240 bpm a step is 62.5 ms; a slice is 250 ms
  const slices = toSlices(equalBounds(1, 4));
  const cutOut = renderSequence(loop(), RATE, slices, seq, { bpm: 240, bars: 1, cut: true });
  const ring = renderSequence(loop(), RATE, slices, seq, { bpm: 240, bars: 1, cut: false });
  const at = Math.round(0.1 * RATE);                    // inside slice 0's tail, after step 1 began
  assert.ok(Math.abs(cutOut[0][at] - 0.4) < 1e-3, "only slice 1 is playing");
  assert.ok(Math.abs(ring[0][at] - 0.6) < 1e-3, "slice 0 (0.2) and slice 1 (0.4) overlap");
});

test("speed fits a source to N bars, the sequence repeats across bars, and the output length is the bars", () => {
  assert.equal(speedFor(2, 0, 120), 1);
  assert.equal(speedFor(4, 2, 120), 1);      // 2 bars at 120 bpm is 4 s
  assert.equal(speedFor(8, 2, 120), 2);
  const one = emptySeq(); one[0] = 0;
  const out = renderSequence(loop(), RATE, toSlices(equalBounds(1, 4)), one, { bpm: 240, bars: 2, cut: false });
  assert.equal(out[0].length, 2 * RATE);
  assert.ok(out[0][Math.round(1.05 * RATE)] > 0.1, "the pattern repeats in bar 2");
});

test("every slice edge is faded, so a cut is never a click", () => {
  const out = renderSequence(loop(), RATE, toSlices(equalBounds(1, 4)), originalOrder(4), { bpm: 240, bars: 1 });
  let maxJump = 0;
  for (let i = 1; i < out[0].length; i++) maxJump = Math.max(maxJump, Math.abs(out[0][i] - out[0][i - 1]));
  assert.ok(maxJump < 0.15, `largest step ${maxJump}`);   // unfaded, the 0.4 to 0.8 cut would jump 0.4 in one sample
});
