import test from "node:test";
import assert from "node:assert/strict";
import { lfoWave, cleanMods, modulated, MAX_MODS } from "./lfo.js";
import { cleanInsert, newInsert, onlySettingsChanged, PLUGINS } from "./plugins.js";
import { fxParamsAt, readsFx } from "./automation.js";

test("the waves swing -1..1 and repeat each cycle", () => {
  assert.ok(Math.abs(lfoWave("sine", 0.25) - 1) < 1e-9);
  assert.equal(lfoWave("square", 0.1), 1); assert.equal(lfoWave("square", 0.6), -1);
  assert.equal(lfoWave("saw", 0.5), 0);
  assert.equal(lfoWave("triangle", 0.25), 0);
  assert.equal(lfoWave("random", 2.2), lfoWave("random", 2.9));      // held for the whole cycle
  assert.notEqual(lfoWave("random", 2.5), lfoWave("random", 3.5));
});
test("junk modulators are dropped, repeats collapse and the count is capped", () => {
  const params = PLUGINS.filter ? PLUGINS.filter.params : {};
  const k = Object.keys(params)[0];
  assert.deepEqual(cleanMods("x", params), []);
  assert.deepEqual(cleanMods([{ p: "nope" }], params), []);
  const m = cleanMods([{ p: k, shape: "weird", beats: 3, depth: 999 }, { p: k }], params);
  assert.equal(m.length, 1); assert.equal(m[0].shape, "sine"); assert.equal(m[0].beats, 4); assert.equal(m[0].depth, 50);
  assert.ok(cleanMods(Object.keys(params).map((p) => ({ p })), params).length <= MAX_MODS);
});
test("a modulated setting moves with the playhead and never leaves its range", () => {
  const specs = { freq: { min: 100, max: 1100, default: 600 } };
  const mods = [{ p: "freq", shape: "square", beats: 4, depth: 20 }];
  assert.equal(modulated({ freq: 600 }, mods, specs, 0.1, 120).freq, 800);      // top half of a 2 s cycle: +20% of 1000
  assert.equal(modulated({ freq: 600 }, mods, specs, 1.5, 120).freq, 400);
  assert.equal(modulated({ freq: 1050 }, mods, specs, 0.1, 120).freq, 1100);    // clamped
  const same = { freq: 600 };
  assert.equal(modulated(same, [], specs, 0, 120), same);
});
test("an effect with a live LFO is read by the engine and its settings move", () => {
  const ins = newInsert("filter"); const p0 = Object.keys(PLUGINS.filter.params)[0];
  const withMod = cleanInsert({ ...ins, mods: [{ p: p0, shape: "saw", beats: 4, depth: 25 }] });
  assert.equal(withMod.mods.length, 1);
  const track = { auto: {}, inserts: [withMod] };
  assert.equal(readsFx(track), true);
  assert.equal(readsFx({ auto: {}, inserts: [ins] }), false);
  assert.notEqual(fxParamsAt(track, withMod, 0.3, 120)[p0], fxParamsAt(track, withMod, 1.3, 120)[p0]);
});
test("adding an LFO rebuilds playback; moving its depth does not", () => {
  const a = newInsert("filter"), p0 = Object.keys(PLUGINS.filter.params)[0];
  const b = { ...a, mods: [{ p: p0, shape: "sine", beats: 4, depth: 10 }] };
  assert.equal(onlySettingsChanged([a], [b]), false);
  assert.equal(onlySettingsChanged([b], [{ ...b, mods: [{ ...b.mods[0], depth: 30 }] }]), true);
});
