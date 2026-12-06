import test from "node:test";
import assert from "node:assert/strict";
import { MIN_SPOKES, angleOf, anchorOf, drawable, isScore, nameLines, plainName, pointAt, radarShape, radarSummary } from "./radar.js";

// A SingZ take as the server's card serves it: the instrument's own dimensions, each the number the coach gave.
const PARTS = [
  { key: "pitch", label: "Pitch 🎯", value: 9.4 },
  { key: "tone", label: "Tone 🎙️", value: 8 },
  { key: "breath", label: "Breath 🫁", value: 6.5 },
  { key: "range", label: "Range 🎼", value: 7 },
  { key: "agility", label: "Agility ⚡", value: 5.5 },
];

const dist = (shape, p) => Math.hypot(p.x - shape.cx, p.y - shape.cy);

test("every vertex sits exactly value/10 of the way out its own spoke", () => {
  const shape = radarShape(PARTS);
  assert.equal(shape.n, 5);
  shape.spokes.forEach((s, i) => {
    assert.ok(Math.abs(dist(shape, s.at) - shape.radius * (PARTS[i].value / 10)) < 1e-9, PARTS[i].key);
    // and it lies on the spoke's own line, not just at the right distance
    const want = pointAt(i, 5, PARTS[i].value / 10, shape.cx, shape.cy, shape.radius);
    assert.ok(Math.abs(s.at.x - want.x) < 1e-9 && Math.abs(s.at.y - want.y) < 1e-9);
  });
});

test("a 10 reaches the outer ring and a 5 is halfway: the scale is the number, not a rescale of the best part", () => {
  const shape = radarShape([
    { key: "a", label: "A", value: 10 }, { key: "b", label: "B", value: 5 }, { key: "c", label: "C", value: 2.5 },
  ]);
  assert.ok(Math.abs(dist(shape, shape.points[0]) - shape.radius) < 1e-9);
  assert.ok(Math.abs(dist(shape, shape.points[1]) - shape.radius / 2) < 1e-9);
  assert.ok(Math.abs(dist(shape, shape.points[2]) - shape.radius / 4) < 1e-9);
  // Eight real numbers that are all low stay low: nothing stretches them to fill the chart.
  const low = radarShape(PARTS.map((p) => ({ ...p, value: 3 })));
  low.points.forEach((q) => assert.ok(Math.abs(dist(low, q) - low.radius * 0.3) < 1e-9));
});

test("the first spoke points straight up and the rest go clockwise", () => {
  const shape = radarShape(PARTS);
  const top = shape.spokes[0].tip;
  assert.ok(Math.abs(top.x - shape.cx) < 1e-9 && top.y < shape.cy);
  assert.ok(Math.abs(angleOf(0, 5) + Math.PI / 2) < 1e-12);
  // the second spoke is to the right of the first (clockwise on a screen whose y grows downward)
  assert.ok(shape.spokes[1].tip.x > shape.cx);
  assert.ok(shape.spokes[4].tip.x < shape.cx);
});

test("a part with no number is left off, never drawn as a zero", () => {
  const parts = [...PARTS.slice(0, 4), { key: "agility", label: "Agility ⚡", value: null }];
  const shape = radarShape(parts);
  assert.equal(shape.n, 4);
  assert.deepEqual(shape.spokes.map((s) => s.key), ["pitch", "tone", "breath", "range"]);
  assert.ok(!shape.spokes.some((s) => s.value === 0));
});

test("what is not a rating is not drawn: out of range, text, NaN and booleans never become a vertex", () => {
  for (const bad of [11, -1, NaN, Infinity, "8", true, undefined, null]) assert.equal(isScore(bad), false, String(bad));
  assert.equal(isScore(0), true);
  assert.equal(isScore(10), true);
  const shape = radarShape([...PARTS.slice(0, 3), { key: "x", label: "X", value: 11 }, { key: "y", label: "Y", value: "9" }]);
  assert.equal(shape.n, 3);
  // an 11 is not clamped into a believable 10
  assert.deepEqual(shape.spokes.map((s) => s.key), ["pitch", "tone", "breath"]);
});

test("under three real numbers there is no shape to draw", () => {
  assert.equal(MIN_SPOKES, 3);
  assert.equal(radarShape([]), null);
  assert.equal(radarShape(null), null);
  assert.equal(radarShape(PARTS.slice(0, 2)), null);
  assert.equal(radarShape([...PARTS.slice(0, 2), { key: "z", label: "Z", value: null }]), null);
  assert.ok(radarShape(PARTS.slice(0, 3)));
  assert.equal(radarSummary(PARTS.slice(0, 2)), "");
});

test("the polygon string is the vertices and nothing else", () => {
  const shape = radarShape(PARTS);
  const pts = shape.polygon.split(" ").map((s) => s.split(",").map(Number));
  assert.equal(pts.length, shape.points.length);
  pts.forEach(([x, y], i) => {
    assert.ok(Math.abs(x - shape.points[i].x) < 0.006 && Math.abs(y - shape.points[i].y) < 0.006);
  });
  // four guide rings, the outer one at the full radius
  assert.deepEqual(shape.rings.map((r) => r.frac), [0.25, 0.5, 0.75, 1]);
});

test("a screen reader gets every part with its real number, in the instrument's order", () => {
  assert.equal(
    radarSummary(PARTS),
    "Skill breakdown: Pitch 9.4 out of 10, Tone 8 out of 10, Breath 6.5 out of 10, Range 7 out of 10, Agility 5.5 out of 10.",
  );
});

test("names lose their emoji, and a long one goes over two lines instead of off the screen", () => {
  assert.equal(plainName("Flow 🌊"), "Flow");
  assert.equal(plainName("Harmony & Melody 🎶"), "Harmony & Melody");
  assert.deepEqual(nameLines("Flow 🌊"), ["Flow"]);
  assert.deepEqual(nameLines("Harmony & Melody"), ["Harmony &", "Melody"]);
  assert.deepEqual(nameLines("Note Length"), ["Note Length"]);
  assert.equal(plainName("🌊"), "🌊"); // a label that is only a mark is kept, not made blank
});

test("names lean outward on the sides and centre on the top and bottom spokes", () => {
  assert.equal(anchorOf(0, 5), "middle");
  assert.equal(anchorOf(1, 5), "start");
  assert.equal(anchorOf(4, 5), "end");
  assert.equal(anchorOf(0, 4), "middle");
  assert.equal(anchorOf(2, 4), "middle");
  assert.equal(anchorOf(1, 4), "start");
  assert.equal(anchorOf(3, 4), "end");
});

test("drawable keeps the server's order and drops only what cannot be drawn", () => {
  const out = drawable([...PARTS, { key: "n", label: "N", value: null }, null, { key: "m", value: 5 }]);
  assert.deepEqual(out.map((p) => p.key), PARTS.map((p) => p.key));
});
