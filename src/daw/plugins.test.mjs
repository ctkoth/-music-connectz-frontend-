import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanInsert, cleanInserts, everyInsert, MAX_DEPTH, movesItself, newInsert, onlySettingsChanged, sidechainsOf, SPLIT_STARTS, SPLIT_WAYS, chainSends, inWords, movable, PLUGINS, removeChain, resplit, splitProblem, splitStart, usedParams } from "./plugins.js";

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

test("a split keeps its chains, as many as its way of splitting allows, and splits inside it three deep", () => {
  const verb = newInsert("reverb"), split = (chains, more) => ({ ...newInsert("split"), chains, ...more });
  assert.deepEqual(cleanInsert(split([[verb]])).chains.map((c) => c.length), [1, 0]);                       // never fewer than two
  assert.equal(cleanInsert(split([[], [], [], [], []])).chains.length, 4);
  assert.equal(cleanInsert(split([[], [], [], []], { way: "bands" })).chains.length, 3);
  assert.equal(cleanInsert(split([[], [], []], { way: "ms" })).chains.length, 2);
  assert.equal(cleanInsert(split([[]], { way: "sideways" })).way, undefined);
  let deep = verb;
  for (let i = 0; i < 6; i++) deep = split([[deep], []]);
  let levels = 0;
  for (let x = cleanInsert(deep); x?.type === "split"; x = x.chains[0][0]) levels++;
  assert.equal(levels, MAX_DEPTH);
  assert.deepEqual(cleanInserts([verb, verb, split([[split([[], []])], []])])[2].chains[0].length, 1);      // where it sits in the list is not how deep it is
  const s = cleanInsert(split([[], []], { strip: [{ mute: 1, sends: { b1: 40, b2: 0 } }, { solo: true }] })).strip;
  assert.deepEqual(s.slice(0, 2), [{ mute: true, sends: { b1: 40 } }, { solo: true }]);
});

test("a change inside a chain is a setting; a change of what is in it is not", () => {
  const verb = newInsert("reverb"), at = (more, strip, way) => ({ ...newInsert("split"), id: "s", way, strip, chains: [[{ ...verb, ...more }], []] }), a = at({});
  assert.equal(onlySettingsChanged([a], [at({ params: { ...verb.params, mix: 90 } })]), true);
  assert.equal(onlySettingsChanged([a], [at({}, [{ mute: true }])]), true);
  assert.equal(onlySettingsChanged([a], [at({ on: false })]), false);
  assert.equal(onlySettingsChanged([a], [at({}, undefined, "ms")]), false);
  assert.equal(onlySettingsChanged([a], [at({ mods: [{ p: "mix" }] })]), false);
  const duck = { ...newInsert("duck"), source: "kick" };
  assert.deepEqual(sidechainsOf({ ...a, chains: [[verb], [duck]] }), ["kick"]);
  assert.deepEqual(everyInsert([{ ...a, chains: [[verb], [duck]] }]).map((i) => i.type), ["split", "reverb", "duck"]);
  assert.equal(movesItself({ ...a, chains: [[{ ...verb, mods: [{ p: "mix" }] }], []] }), true);
  assert.equal(movesItself(a), false);
});

test("taking a chain out moves the ones after it up, with everything that is theirs", () => {
  const c = (type) => newInsert(type), base = cleanInsert({ ...newInsert("split"), chains: [[c("comp")], [c("delay")], [c("filter")]], strip: [{}, { mute: true }, { solo: true, sends: { b1: 40 } }], params: { levelB: -6, levelC: -12, panC: 50 }, mods: [{ p: "levelB", depth: 10 }, { p: "panC", depth: 20 }] });
  const out = removeChain(base, 1);
  assert.deepEqual(out.chains.map((x) => x.map((i) => i.type)), [["comp"], ["filter"]]);
  assert.deepEqual([out.params.levelB, out.params.panB, out.params.levelC, out.params.panC], [-12, 50, 0, 0]);
  assert.deepEqual(out.strip.slice(0, 2), [{}, { solo: true, sends: { b1: 40 } }]);
  assert.deepEqual(out.mods.map((m) => m.p), ["panB"]);
  assert.deepEqual(cleanInsert(out), out);
});
test("a split is never re-shared in a way that would drop a chain with effects in it", () => {
  const four = cleanInsert({ ...newInsert("split"), chains: [[], [], [], [newInsert("comp")]] });
  assert.match(splitProblem(four, "bands"), /room for 3 chains\. Empty Chain D first/);
  assert.equal(resplit(four, "bands"), four);
  const roomy = { ...four, chains: [[newInsert("comp")], [], [], []] };
  assert.equal(splitProblem(roomy, "ms"), ""); assert.equal(resplit(roomy, "ms").chains.length, 2);
});
test("a split offers only the settings that do something the way it is split", () => {
  const s = newInsert("split"), three = { ...s, chains: [[], [], []] };
  assert.deepEqual(usedParams(s), ["mix", "levelA", "levelB", "panA", "panB"]);
  assert.ok(!usedParams(three).includes("mix"));
  assert.deepEqual(usedParams({ ...three, way: "bands" }).slice(-2), ["low", "high"]);
  assert.ok(!usedParams({ ...s, way: "bands" }).includes("high"));
  assert.ok(movable(newInsert("reverb")).includes("mix") && !movable(newInsert("reverb")).includes("decay"));
});
test("every ready-made split is one the cleaner keeps whole, made of free effects", () => {
  SPLIT_STARTS.forEach((x, i) => {
    const made = splitStart(newInsert("split"), i);
    assert.deepEqual(cleanInsert(made), made); assert.equal(made.way || "same", x.way);
    assert.deepEqual(made.chains.map((c) => c.length), x.chains.map((c) => c.length));
    for (const e of made.chains.flat()) { assert.ok(!PLUGINS[e.type].statz, e.type); const [, want] = x.chains.flat().find(([t]) => t === e.type); for (const [p, v] of Object.entries(want)) assert.equal(e.params[p], v, `${e.type} ${p}`); }
  });
  assert.ok(Object.values(SPLIT_WAYS).every((w) => w.why.length > 20));
});
test("what the chains send is found at any depth, and not from an effect that is off", () => {
  const deep = cleanInsert({ ...newInsert("split"), chains: [[{ ...newInsert("split"), chains: [[], []], strip: [{ sends: { b2: 10 } }] }], []], strip: [{}, { sends: { b1: 30 } }] });
  assert.deepEqual(chainSends(deep).sort(), ["b1", "b2"]); assert.deepEqual(chainSends({ ...deep, on: false }), []);
});
test("values read the way people say them", () => {
  const hz = { unit: "Hz" }, db = { unit: "dB" };
  assert.deepEqual([inWords(hz, 80), inWords(hz, 1234), inWords(hz, 12800), inWords(db, -6.5), inWords(db, 12), inWords({ unit: "", fmt: () => "1/8" }, 0.5)], ["80 Hz", "1.2 kHz", "13 kHz", "-6.5 dB", "12 dB", "1/8"]);
});
