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

import { cleanPatch as _cp, MAX_GRID as _MG } from "./plugins.js";
test("a Grid patch can branch and merge but never loop or nest", () => {
  const a = _ni("gain"), b = _ni("comp"), c = _ni("gain");
  const p = _cp([{ ...a, from: "in" }, { ...b, from: a.id, out: true }, { ...c, from: "zzz" }, { ..._ni("grid") }, { ..._ni("split") }, { ..._ni("duck") }]);
  assert.equal(p.length, 3);
  assert.equal(p[2].from, "in");                    // an unknown source falls back to the input
  const loop = _cp([{ ...a, from: b.id }, { ...b, from: a.id }]);   // a points at b, which comes later: not allowed
  assert.equal(loop[0].from, "in");
  assert.ok(p.some((m) => m.out));
  assert.equal(_cp(Array.from({ length: 12 }, () => _ni("gain"))).length, _MG);
  assert.deepEqual(_cp("junk"), []);
});

import { newInsert as fxNew, cleanInsert as fxClean, onlySettingsChanged as fxLive } from "./plugins.js";
test("a formula effect keeps its text, bounds it, and a new text restarts the chain", () => {
  const f = fxNew("formula");
  assert.equal(typeof f.expr, "string");
  assert.equal(fxClean({ ...f, expr: "x*2" }).expr, "x*2");
  assert.ok(fxClean({ ...f, expr: "x".repeat(900) }).expr.length <= 200);
  assert.equal(fxLive([f], [{ ...f, params: { ...f.params, a: 0.9 } }]), true);
  assert.equal(fxLive([f], [{ ...f, expr: "x*2" }]), false);
});

test("a split carries a volume for each chain and old splits get 0 dB", () => {
  const sp = fxNew("split");
  assert.equal(sp.params.levelA, 0); assert.equal(sp.params.levelB, 0);
  assert.equal(fxClean({ type: "split", params: { mix: 30 } }).params.levelB, 0);
  assert.equal(fxClean({ ...sp, params: { ...sp.params, levelA: -500 } }).params.levelA, -60);
});
