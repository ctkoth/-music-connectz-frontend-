import test from "node:test";
import assert from "node:assert/strict";
import { bothWays, cleanMods, lfoWave, MAX_MODS, modAt, modName, modSentence, modTargets, modulated, newMod, spanOf } from "./lfo.js";
const reachOf = (m, v, spec) => spanOf([m], m.p, v, spec);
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
test("junk modulators are dropped and the count is capped", () => {
  const params = PLUGINS.filter ? PLUGINS.filter.params : {};
  const k = Object.keys(params)[0];
  assert.deepEqual(cleanMods("x", params), []);
  assert.deepEqual(cleanMods([{ p: "nope" }], params), []);
  const m = cleanMods([{ p: k, shape: "weird", beats: 3, depth: 999 }, { p: k }], params);
  assert.equal(m.length, 2); assert.notEqual(m[0].id, m[1].id); assert.equal(m[0].shape, "sine"); assert.equal(m[0].beats, 4); assert.equal(m[0].depth, 50);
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
  const ins = newInsert("filter"), p0 = "freq";
  assert.equal(cleanInsert({ ...ins, mods: [{ p: "mode", shape: "saw", beats: 4, depth: 25 }] }).mods, undefined);    // low-pass or high-pass is a switch, not something that moves
  const withMod = cleanInsert({ ...ins, mods: [{ p: p0, shape: "saw", beats: 4, depth: 25 }] });
  assert.equal(withMod.mods.length, 1);
  const track = { auto: {}, inserts: [withMod] };
  assert.equal(readsFx(track), true);
  assert.equal(readsFx({ auto: {}, inserts: [ins] }), false);
  assert.notEqual(fxParamsAt(track, withMod, 0.3, 120)[p0], fxParamsAt(track, withMod, 1.3, 120)[p0]);
});
test("adding an LFO rebuilds playback; moving its depth does not", () => {
  const a = newInsert("filter"), p0 = "freq";
  const b = { ...a, mods: [{ p: p0, shape: "sine", beats: 4, depth: 10 }] };
  assert.equal(onlySettingsChanged([a], [b]), false);
  assert.equal(onlySettingsChanged([b], [{ ...b, mods: [{ ...b.mods[0], depth: 30 }] }]), true);
});

const specs = { mix: { min: 0, max: 100, default: 50 }, freq: { min: 20, max: 20480, default: 640 } };
const ears = (over) => ({ beat: (t) => t * 2, level: () => 0, since: () => null, ...over });

test("every kind comes out of its own cleaning unchanged", () => {
  for (const kind of ["lfo", "steps", "follow", "hits"]) { const m = newMod(kind, "mix"); assert.deepEqual(cleanMods([m], specs), [m], kind); }
  const s = cleanMods([{ kind: "steps", p: "mix", steps: [999, "x", -999], beats: 7, glide: 1 }], specs)[0];
  assert.deepEqual([s.steps, s.beats, s.glide], [[100, 0, -100], 0.25, true]);
  const f = cleanMods([{ kind: "follow", p: "mix", rise: 0, fall: 99999, depth: -400 }], specs)[0];
  assert.deepEqual([f.rise, f.fall, f.depth, f.src], [1, 3000, -100, ""]);
  assert.equal(newMod("lfo", "mix", { taken: ["m1", "m2"] }).id, "m3");
});

test("steps are held in time with the beat, or glide from one to the next", () => {
  const m = { ...newMod("steps", "mix"), steps: [100, 0, -100, 0], beats: 0.5 };
  assert.deepEqual([0, 0.49, 0.5, 1, 1.5, 2, 2.6].map((b) => modAt(m, 0, b, null)), [1, 1, 0, -1, 0, 1, 0]);
  assert.equal(modAt({ ...m, glide: true }, 0, 0.25, null), 0.5);
  assert.equal(modulated({ mix: 50 }, [{ ...m, depth: 20 }], specs, 0.5, 120).mix, 30);
});

test("a track's loudness pushes a setting one way, whichever way the depth points", () => {
  const m = { ...newMod("follow", "mix"), depth: 40 };
  assert.equal(modulated({ mix: 50 }, [m], specs, 1, 120, ears({ level: () => 0.5 })).mix, 70);
  assert.equal(modulated({ mix: 50 }, [{ ...m, depth: -40 }], specs, 1, 120, ears({ level: () => 1 })).mix, 10);
  assert.equal(modulated({ mix: 50 }, [m], specs, 1, 120, null).mix, 50);
  assert.equal(bothWays(m), false);
});

test("a hit pushes, and lets go over its fall", () => {
  const m = { ...newMod("hits", "mix"), depth: 50, rise: 10, fall: 200 }, at = (since) => modulated({ mix: 20 }, [m], specs, 1, 120, ears({ since: () => since })).mix;
  assert.equal(at(null), 20);
  assert.equal(at(0.005), 45);
  assert.equal(at(0.01), 70);
  assert.ok(at(0.06) < 60 && at(0.06) > 30);
  assert.ok(at(0.25) < 21);
});

test("a frequency moves by octaves, as far down as up", () => {
  const m = { ...newMod("lfo", "freq", { hz: true }), shape: "square", depth: 20 };                    // ten octaves in all, so two either way
  assert.ok(Math.abs(modulated({ freq: 640 }, [m], specs, 0.1, 120).freq - 2560) < 1e-6);
  assert.ok(Math.abs(modulated({ freq: 640 }, [m], specs, 1.1, 120).freq - 160) < 1e-6);
  assert.deepEqual(reachOf(m, 640, specs.freq).map(Math.round), [160, 2560]);
  assert.deepEqual(reachOf({ ...m, oct: undefined, depth: 1 }, 640, specs.freq).map(Math.round), [435, 845]);   // one saved before octaves sounds as it did
  assert.deepEqual(reachOf({ ...newMod("follow", "mix"), depth: -30 }, 50, specs.mix), [20, 50]);
});

test("one modulator can open and close another", () => {
  const lfo = { ...newMod("lfo", "mix"), shape: "square", depth: 40 }, voice = { ...newMod("follow", "@m1", { taken: ["m1"] }), depth: 100 }, mods = cleanMods([lfo, voice], specs);
  assert.equal(mods.length, 2);
  const at = (level) => modulated({ mix: 50 }, mods, specs, 0.1, 120, ears({ level: () => level })).mix;
  assert.deepEqual([at(0), at(0.5), at(1)], [50, 70, 90]);
  assert.equal(modulated({ mix: 50 }, [lfo, { ...voice, depth: -100 }], specs, 0.1, 120, ears({ level: () => 1 })).mix, 50);
  assert.equal(cleanMods([voice], specs).length, 0);                                                   // nothing left to move
  assert.equal(cleanMods([{ ...lfo, p: "@m1" }], specs).length, 0);                                    // and never itself
  assert.equal(cleanMods([lfo, voice, { ...voice, id: "m3", p: "@m2" }], specs).length, 2);            // one deep, so it can always be followed
});

test("the words say what a modulator does, in the setting's own units", () => {
  const say = (v) => `${Math.round(v)}`, sp = { ...specs.freq, label: "Frequency", unit: "Hz" }, lfo = newMod("lfo", "freq", { hz: true }), hits = { ...newMod("hits", "freq", { taken: ["m1"] }), depth: 10 };
  assert.equal(modSentence({ ...lfo, depth: 20 }, [lfo], sp, 640, say), "Frequency goes between 160 and 2560, once every 1 bar.");
  assert.equal(modSentence(hits, [lfo, hits], sp, 640, say), "Every hit takes frequency from 640 to 2686, and back over 200 ms.");
  assert.equal(modSentence({ ...newMod("follow", "freq"), depth: -10 }, [], sp, 3000, say), "Frequency goes from 3000 when it is quiet to 954 when it is loud.");
  const on = { ...newMod("follow", "@m1", { taken: ["m1"] }), depth: 100 }, all = [lfo, on];
  assert.equal(modSentence(on, all, undefined, 0, say), "LFO 1 stands still when it is quiet and moves fully when it is loud.");
  assert.equal(modSentence({ ...on, depth: -40 }, all, undefined, 0, say), "LFO 1 moves fully when it is quiet and moves 60% as far when it is loud.");
  assert.equal(modSentence({ ...lfo, depth: 0 }, [lfo], sp, 640, say), "The amount is 0, so it moves nothing.");
  assert.equal(modName(all, on), "Loudness 2");
});
test("a modulator can be put on another one, but never in a ring or a third deep", () => {
  const a = newMod("lfo", "freq"), b = newMod("follow", "mix", { taken: ["m1"] }), settings = [["freq", "Frequency"], ["mix", "Mix"]], keys = (mods, m) => modTargets(mods, m, settings).map(([k]) => k);
  assert.deepEqual(keys([a, b], b), ["freq", "mix", "@m1"]);
  const moving = [a, { ...b, p: "@m1" }];
  assert.deepEqual(keys(moving, moving[1]), ["freq", "mix", "@m1"]);
  assert.deepEqual(keys(moving, a), ["freq", "mix"]);           // something moves it already
});
test("a modulator keeps its place, and its name, when it or another one is put on something else", () => {
  const a = newMod("lfo", "freq"), b = { ...newMod("follow", "@m1", { taken: ["m1"] }) }, c = newMod("steps", "mix", { taken: ["m1", "m2"] }), out = cleanMods([a, b, c], specs);
  assert.deepEqual(out.map((m) => m.id), ["m1", "m2", "m3"]);
  assert.deepEqual(cleanMods([b, c, a], specs).map((m) => m.id), ["m2", "m3", "m1"]);
  assert.deepEqual(cleanMods([{ ...a, p: "gone" }, b, c], specs).map((m) => m.id), ["m3"]);
});
test("two modulators on one setting are shown as far as they reach together, and steps only as far as they are drawn", () => {
  const a = { ...newMod("lfo", "mix"), depth: 10 }, b = { ...newMod("follow", "mix"), depth: 30 };
  assert.deepEqual(spanOf([a, b], "mix", 50, specs.mix), [40, 90]);
  assert.deepEqual(spanOf([{ ...newMod("steps", "mix"), depth: 50, steps: [0, 40, 100] }], "mix", 20, specs.mix), [20, 70]);
  assert.deepEqual(spanOf([a], "freq", 640, specs.freq), [640, 640]);
});

test("an old modulator on a setting that can't move is named, wherever it sits, and a good one is not", async () => {
  const { cleanInserts, newInsert, stillMods } = await import("./plugins.js");
  const verb = { ...newInsert("reverb"), mods: [{ p: "decay", shape: "sine", beats: 4, depth: 20 }, { p: "mix", shape: "sine", beats: 4, depth: 20 }] };
  const split = { ...newInsert("split"), chains: [[verb], []] };
  assert.deepEqual(stillMods([verb]), stillMods([split]));
  assert.equal(stillMods([verb]).length, 1);
  assert.match(stillMods([verb])[0], /Decay/i);
  assert.deepEqual(stillMods(cleanInserts([verb, split])), []);
  assert.deepEqual([stillMods(null), stillMods([null, { type: "gone", mods: [{ p: "decay" }] }])], [[], []]);
});
