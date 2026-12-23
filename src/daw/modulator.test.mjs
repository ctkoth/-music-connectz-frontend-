import test from "node:test";
import assert from "node:assert/strict";
import { lfoPoints, writeInto } from "./modulator.js";
import { cleanLane } from "./automation.js";

test("a sine swings either side of the centre by the depth, one cycle per beat length", () => {
  const p = lfoPoints("volume", { shape: "sine", beats: 4, depth: 6, center: -6, from: 0, to: 2, bpm: 120 });   // one bar = 2 s
  const vs = p.map((x) => x.v);
  assert.ok(Math.abs(Math.max(...vs) - 0) < 1e-6 && Math.abs(Math.min(...vs) + 12) < 1e-6);
  assert.ok(Math.abs(p[0].v + 6) < 1e-9);                       // starts at the centre
  assert.ok(Math.abs(p[p.length - 1].t - 2) < 1e-3);
});
test("triangle goes -1 to 1 and back; saw ramps up", () => {
  const t = lfoPoints("pan", { shape: "triangle", beats: 4, depth: 1, from: 0, to: 2, bpm: 120 }).map((x) => x.v);
  assert.equal(t[0], -1); assert.equal(Math.max(...t), 1);
  const s = lfoPoints("pan", { shape: "saw", beats: 4, depth: 0.5, from: 0, to: 1.9, bpm: 120 }).map((x) => x.v);
  assert.ok(s.every((v, i) => i === 0 || v >= s[i - 1]));
});
test("a square has two levels and survives the lane cleaner with no points lost", () => {
  const p = lfoPoints("volume", { shape: "square", beats: 2, depth: 3, from: 0, to: 4, bpm: 120 });
  assert.deepEqual([...new Set(p.map((x) => x.v))].sort((a, b) => a - b), [-3, 3]);
  assert.equal(cleanLane("volume", { points: p }).points.length, p.length);
});
test("values stay inside the parameter's range and bad requests give nothing", () => {
  assert.ok(lfoPoints("pan", { depth: 5, from: 0, to: 2 }).every((x) => x.v >= -1 && x.v <= 1));
  assert.ok(lfoPoints("volume", { depth: 99, center: 0, from: 0, to: 2 }).every((x) => x.v >= -60 && x.v <= 12));
  assert.deepEqual(lfoPoints("nope", {}), []);
  assert.deepEqual(lfoPoints("pan", { from: 3, to: 1 }), []);
});
test("writing keeps points outside the stretch and replaces inside it", () => {
  const lane = { on: false, points: [{ t: 0, v: 1 }, { t: 5, v: 2 }, { t: 9, v: 3 }] };
  const out = writeInto(lane, [{ t: 4, v: 0 }, { t: 6, v: 0 }], 4, 6);
  assert.deepEqual(out.points.map((p) => p.t), [0, 4, 6, 9]);
  assert.equal(out.on, true);
});

test("random steps are repeatable, held, and inside the depth", () => {
  const a = lfoPoints("volume", { shape: "random", beats: 1, depth: 6, from: 0, to: 4, bpm: 120 });
  const b = lfoPoints("volume", { shape: "random", beats: 1, depth: 6, from: 0, to: 4, bpm: 120 });
  assert.deepEqual(a, b);
  assert.ok(a.length >= 8);
  for (const p of a) assert.ok(p.v >= -6 - 1e-9 && p.v <= 6 + 1e-9);
  for (let i = 0; i < a.length; i += 2) assert.equal(a[i].v, a[i + 1].v);
});

test("an envelope starts at the top of each cycle and fades down", () => {
  const p = lfoPoints("volume", { shape: "envelope", beats: 4, depth: 6, from: 0, to: 4, bpm: 120 });
  assert.ok(Math.abs(p[0].v - 6 * (-1 + 2)) < 1e-6);
  assert.ok(p[8].v < p[0].v);
});
