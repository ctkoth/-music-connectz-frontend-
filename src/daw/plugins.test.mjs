import { test } from "node:test";
import assert from "node:assert/strict";

test("an effect's blend amount survives cleaning, and 100 is not stored", async () => {
  const { cleanInsert, newInsert } = await import("./plugins.js");
  const half = cleanInsert({ ...newInsert("comp"), amount: 50 });
  assert.equal(half.amount, 50);
  assert.equal(cleanInsert({ ...newInsert("comp"), amount: 100 }).amount, undefined);
  assert.equal(cleanInsert({ ...newInsert("comp"), amount: 900 }).amount, undefined);   // clamped to 100 = untouched
  assert.equal(cleanInsert({ ...newInsert("comp"), amount: -5 }).amount, 0);
});

import { cutQ } from "./plugins.js";
test("a cut's Q is converted to decibels, so a linear Butterworth 0.7071 is −3.01 dB", () => {
  assert.ok(Math.abs(cutQ(Math.SQRT1_2) - (-3.0103)) < 0.001);
  assert.ok(Math.abs(cutQ(1) - 0) < 1e-9);
  assert.ok(Number.isFinite(cutQ(0)), "a zero Q is clamped, not infinite");
});
