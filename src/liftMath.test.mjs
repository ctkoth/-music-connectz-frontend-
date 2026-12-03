import { test } from "node:test";
import assert from "node:assert/strict";
import { PLATES, STEP, fromCm, pctTable, platesFor, platesLine, toCm } from "./liftMath.js";

test("plates per side, heaviest first, exact for a standard set", () => {
  const r = platesFor(102.5, 20, PLATES.kg);
  assert.equal(platesLine(r.perSide), "1 × 25, 1 × 15, 1 × 1.25");
  assert.equal(r.loaded, 102.5); assert.equal(r.short, 0);
  assert.equal(platesLine(platesFor(225, 45, PLATES.lb).perSide), "2 × 45");
});

test("a weight the plates can't make says how far short, and a weight under the bar says so", () => {
  const r = platesFor(101, 20, PLATES.kg);
  assert.equal(r.loaded, 100); assert.equal(r.short, 1);
  assert.ok(platesFor(15, 20, PLATES.kg).under);
  const few = platesFor(140, 20, [25], 1);                  // only one pair of 25s
  assert.equal(few.loaded, 70); assert.equal(few.short, 70);
});

test("% of the estimated max rounds down to a loadable step", () => {
  const t = pctTable(100, STEP.kg, [90, 73]);
  assert.deepEqual(t, [{ pct: 90, w: 90 }, { pct: 73, w: 72.5 }]);
  assert.deepEqual(pctTable(null, 2.5), []);
});

test("tape lengths in inches for a member who uses pounds", () => {
  assert.equal(fromCm(91.4, "in"), 36);
  assert.equal(toCm(36, "in"), 91.4);
  assert.equal(toCm("", "cm"), null);
});
