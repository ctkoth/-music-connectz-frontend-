import test from "node:test";
import assert from "node:assert/strict";
import { applyEdit, range, peakOf, describe } from "./wave.js";

const ramp = (n) => [Float32Array.from({ length: n }, (_, i) => (i + 1) / n)];
test("a tiny or missing selection is the whole recording", () => {
  assert.equal(range(ramp(100), 100, null).whole, true);
  assert.equal(range(ramp(100), 100, [0.5, 0.5]).whole, true);
  assert.deepEqual(range(ramp(100), 100, [0.8, 0.2]), { from: 20, to: 80, whole: false });
});
test("reverse flips only the selection and leaves the input alone", () => {
  const ch = ramp(10); const before = Array.from(ch[0]);
  const out = applyEdit(ch, 10, "reverse", [0.2, 0.6]);
  assert.deepEqual(Array.from(ch[0]), before);
  assert.equal(out[0][2], ch[0][5]); assert.equal(out[0][5], ch[0][2]); assert.equal(out[0][0], ch[0][0]);
});
test("cut shortens, crop keeps, silence keeps the length", () => {
  const ch = ramp(100);
  assert.equal(applyEdit(ch, 100, "cut", [0.2, 0.5])[0].length, 70);
  assert.equal(applyEdit(ch, 100, "crop", [0.2, 0.5])[0].length, 30);
  const s = applyEdit(ch, 100, "silence", [0.2, 0.5])[0];
  assert.equal(s.length, 100); assert.equal(peakOf([s], 20, 50), 0); assert.ok(s[60] > 0);
});
test("fades go to and from silence", () => {
  const ones = [new Float32Array(100).fill(1)];
  const fi = applyEdit(ones, 100, "fadein", null)[0]; assert.equal(fi[0], 0); assert.equal(fi[99], 1);
  const fo = applyEdit(ones, 100, "fadeout", null)[0]; assert.equal(fo[0], 1); assert.equal(fo[99], 0);
});
test("normalize reaches -1 dBFS and leaves silence alone", () => {
  const q = [Float32Array.from([0.1, -0.25, 0.05])];
  assert.ok(Math.abs(peakOf(applyEdit(q, 3, "normalize", null)) - 10 ** (-1 / 20)) < 1e-6);
  assert.equal(peakOf(applyEdit([new Float32Array(5)], 5, "normalize", null)), 0);
});
test("gain is clamped and never clips past full scale", () => {
  const q = [Float32Array.from([0.5, -0.5])];
  assert.equal(peakOf(applyEdit(q, 2, "gain", null, { db: 60 })), 1);
  assert.ok(Math.abs(applyEdit(q, 2, "gain", null, { db: -6 })[0][0] - 0.5 * 10 ** (-6 / 20)) < 1e-6);
});
test("the sentence says how much will change", () => {
  assert.match(describe("cut", ramp(100), 100, [0, 0.5]), /0\.50 s comes out/);
  assert.match(describe("reverse", ramp(100), 100, null), /whole recording/);
});
