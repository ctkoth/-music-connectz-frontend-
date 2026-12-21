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

import { cleanInsert as _ci, newInsert as _ni, onlySettingsChanged as _osc, cleanChains as _cc, MAX_CHAIN as _MC } from "./plugins.js";
test("a parallel split keeps two chains, one level deep, capped", () => {
  const sp = _ni("split");
  assert.deepEqual(sp.chains, [[], []]);
  const many = Array.from({ length: 9 }, () => _ni("gain"));
  const c = _ci({ ...sp, chains: [[...many, _ni("split"), _ni("duck")], [_ni("comp")]] });
  assert.equal(c.chains[0].length, _MC);
  assert.ok(c.chains.flat().every((x) => x.type !== "split" && x.type !== "duck"));
  assert.equal(c.chains[1][0].type, "comp");
  assert.deepEqual(_cc("junk"), [[], []]);
});
test("editing a branch restarts playback; moving the blend does not", () => {
  const a = _ni("split"), b = { ...a, chains: [[_ni("gain")], []] };
  assert.equal(_osc([a], [b]), false);
  assert.equal(_osc([a], [{ ...a, params: { mix: 80 } }]), true);
});
