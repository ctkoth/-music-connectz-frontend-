import test from "node:test";
import assert from "node:assert/strict";
import { DISTANCES, STEPS, distanceText, movePair, pairText, stopOf, toKmStored, usesMiles } from "./rangeSteps.js";

test("a handle at its end is no limit, and a full-width slider is no gate at all", () => {
  const s = STEPS.exp;
  assert.deepEqual(movePair(s, null, 0, 4), [5, null]);
  assert.deepEqual(movePair(s, [5, null], 1, 6), [5, 10]);
  assert.equal(movePair(s, [5, null], 0, 0), null);
});
test("the handles meet and never cross", () => {
  assert.deepEqual(movePair(STEPS.skill, [7, 9], 0, 9), [9, 9]);
  assert.deepEqual(movePair(STEPS.skill, [7, 9], 1, 0), [7, 7]);
});
test("a stored value between stops sits on the nearest and is not changed by being shown", () => {
  assert.equal(STEPS.price[stopOf(STEPS.price, 2250, 0)], 2000);
  assert.deepEqual(movePair(STEPS.price, [2250, null], 1, 8), [2250, 5000]);
});
test("steps climb", () => {
  for (const [k, s] of Object.entries(STEPS)) assert.ok(s.every((v, i) => !i || v > s[i - 1]), k);
});
test("words", () => {
  assert.deepEqual([null, [5, null], [null, 5], [7, 9], [7, 7]].map((p) => pairText(p)), ["Any", "5 or more", "Up to 5", "7 – 9", "7"]);
});
test("miles where people drive in miles, and every chip survives being stored in km", () => {
  assert.deepEqual(["en-US", "en-GB", "en-CA", "fr-FR", "en"].map(usesMiles), [true, true, false, false, true]);
  for (const m of [true, false]) for (const d of DISTANCES) assert.equal(distanceText(toKmStored(d, m), m), `${d} ${m ? "mi" : "km"}`);
  assert.equal(distanceText(0.4, true), "under 1 mi");
});
