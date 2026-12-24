import test from "node:test";
import assert from "node:assert/strict";
import { rpeValue, rpeField, stepText, chipText, avgLine, anyAvg } from "./setRpe.js";

test("blank clears, halves pass, everything else is not sent", () => {
  assert.equal(rpeValue(""), null);
  assert.equal(rpeValue(null), null);
  assert.equal(rpeValue("8.5"), 8.5);
  assert.equal(rpeValue(10), 10);
  for (const bad of ["x", 0, 0.5, 10.5, "7.3", -1, NaN]) assert.equal(rpeValue(bad), undefined, String(bad));
});

test("a set logged without one carries no rpe key at all", () => {
  assert.deepEqual(rpeField(""), {});
  assert.deepEqual(rpeField("nope"), {});
  assert.deepEqual(rpeField("9"), { rpe: 9 });
});

test("words never show a zero or an invented number", () => {
  assert.equal(stepText(8), "8");
  assert.equal(stepText(8.5), "8.5");
  assert.equal(chipText({ rpe: null }), "");
  assert.equal(chipText({}), "");
  assert.equal(chipText({ rpe: 7.5 }), "RPE 7.5");
});

test("the average says how many sets it covers", () => {
  assert.equal(avgLine({ rpe_avg: null, rpe_sets: 0 }), "");
  assert.equal(avgLine({ rpe_avg: 7.5, rpe_sets: 2 }), "RPE 7.5 on average, from 2 sets you rated");
  assert.equal(avgLine({ rpe_avg: 9, rpe_sets: 1 }), "RPE 9 on average, from 1 set you rated");
  assert.equal(anyAvg([{ rpe_avg: null }, { rpe_avg: 8 }]), true);
  assert.equal(anyAvg([{ rpe_avg: null }]), false);
  assert.equal(anyAvg(undefined), false);
});
