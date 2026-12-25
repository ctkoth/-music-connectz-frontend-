import test from "node:test";
import assert from "node:assert/strict";
import { cleanLauncher, cleanSlot, cutBars, fitOf, framesOf, fromKey, fromNote, loopOf, PAD_KEYS, padSounds, recordPlan, roundAt, SCENE_KEYS, setSlot, slotFromRegion, SLOTS } from "./launcher.js";
import { cleanSession, pruneSources } from "./session.js";

const sources = { s1: { name: "Hook", duration: 9, channels: 1, rate: 48000 } };
const clip = (more) => cleanSlot({ src: "s1", in: 0.5, out: 8.5, name: "Hook", ...more }, sources);

test("a pad is kept as it was made, and what no longer exists is empty", () => {
  assert.deepEqual(cleanSlot({ loop: "drums:trap", from: 1, bars: 2, follow: "next:4" }, {}), { loop: "drums:trap", from: 1, bars: 2, follow: "next:4" });
  assert.equal(clip().out, 8.5);
  assert.equal(clip({ follow: "explode:3" }).follow, undefined);
  assert.equal(clip({ nudge: 9 }).nudge, 0.25);
  assert.equal(cleanSlot({ src: "gone", in: 0, out: 4 }, sources), null);
  assert.equal(cleanSlot({ src: "s1", in: 4, out: 4 }, sources), null);
  assert.equal(cleanSlot("nonsense", sources), null);
  const l = cleanLauncher({ quant: "never", cols: ["t1", "t9"], slots: [{ loop: "drums:trap" }, { src: "gone" }] }, sources, [{ id: "t1" }]);
  assert.equal(l.quant, "bar");
  assert.deepEqual(l.cols, ["t1", null, null, null]);
  assert.equal(l.slots.length, SLOTS);
  assert.equal(l.slots[1], null);
  assert.equal(cleanLauncher(null, sources, []), null);
});

test("a session keeps its pads, and keeps a recording for as long as a pad plays it", () => {
  const raw = { name: "Set", tracks: [{ id: "t1", name: "Vox", playlists: [{ id: "p", regions: [] }] }], sources: { ...sources, s2: { name: "Unused", duration: 3, channels: 1, rate: 48000 } },
    launcher: { quant: "beat", cols: ["t1"], slots: [clip()] } };
  const s = cleanSession(raw);
  assert.deepEqual(padSounds(s), ["s1"]);
  assert.equal(s.launcher.cols[0], "t1");
  const kept = pruneSources(s);
  assert.ok(kept.sources.s1 && !kept.sources.s2);
  assert.equal(pruneSources({ ...s, launcher: setSlot(s.launcher, 0, null) }).sources.s1, undefined);
  assert.equal(cleanSession({ ...raw, launcher: undefined }).launcher, undefined);
});

test("a clip goes into a pad as the same stretch of the same recording", () => {
  assert.deepEqual(slotFromRegion({ id: "r1", src: "s1", in: 1, out: 3, name: "Take 2" }, "Vox"), { src: "s1", in: 1, out: 3, name: "Vox: Take 2", from: 0, bars: 0 });
  assert.equal(slotFromRegion({ src: "s1", in: 0, out: 3, name: "Pop beat, bars 1 to 3.wav" }, "Pop beat").name, "Pop beat, bars 1 to 3");
});

test("a clip fills the nearest whole bars, and is only stretched when asked", () => {
  assert.deepEqual(fitOf(clip(), 120), { bars: 4, ratio: 1 });                                        // eight seconds at 120 is four bars
  assert.deepEqual(fitOf(clip(), 110), { bars: 4, ratio: 1 });
  const s = fitOf(clip({ fit: "stretch" }), 110);
  assert.equal(s.bars, 4);
  assert.ok(Math.abs(s.ratio - 120 / 110) < 1e-9);
  // Four bars played at 120 stay four bars at 80, where the nearest number would have been three.
  assert.equal(fitOf(clip({ fit: "stretch", bpm: 120 }), 80).bars, 4);
  assert.equal(fitOf(clip({ bpm: 120 }), 80).bars, 3);
  // Past half or double it would sound like another recording, so it is left alone.
  assert.equal(fitOf(clip({ fit: "stretch", bpm: 120 }), 40).ratio, 1);
  assert.deepEqual(fitOf({ loop: "drums:trap" }, 90), { bars: 4, ratio: 1 });
});

test("the loop is the bars that were picked, and never more than there are", () => {
  assert.deepEqual(loopOf(clip(), 120), { from: 0, bars: 4 });
  assert.deepEqual(loopOf(clip({ from: 1, bars: 2 }), 120), { from: 1, bars: 2 });
  assert.deepEqual(loopOf(clip({ from: 3, bars: 4 }), 120), { from: 3, bars: 1 });
  assert.deepEqual(loopOf(clip({ from: 9 }), 120), { from: 3, bars: 1 });
  assert.deepEqual(loopOf({ loop: "bass:x", from: 2, bars: 0 }, 70), { from: 2, bars: 2 });
});

test("frames come from inside the recording, moved by hand if asked", () => {
  const rate = 1000, f = framesOf(clip(), rate, 120, 9000);
  assert.deepEqual([f.start, f.take, f.total, f.lead], [500, 8000, 8000, 0]);
  assert.equal(framesOf(clip({ nudge: 0.1 }), rate, 120, 9000).start, 600);
  const early = framesOf(cleanSlot({ src: "s1", in: 0.1, out: 8.1, nudge: -0.2 }, sources), rate, 120, 9000);
  assert.deepEqual([early.start, early.lead], [0, 100]);
  assert.equal(framesOf(clip({ out: 12 }), rate, 120, 9000).take, 8500);                               // no further than the recording goes
});

test("the bars that go round are exactly that long and quiet at both ends", () => {
  const rate = 1000, x = Float32Array.from({ length: 8000 }, (_, i) => 1 + i), [out] = cutBars([x], rate, 120, { from: 1, bars: 2 });
  assert.equal(out.length, 4000);
  assert.equal(out[100], x[2100]);
  assert.ok(out[0] < x[2000] && out.at(-1) < x[5999]);
  assert.equal(cutBars([x], rate, 120, { from: 3, bars: 4 })[0].length, 8000);                         // past the end is silence, not a shorter loop
});

test("a take starts on a bar line with a beat's warning, or after a bar of clicks", () => {
  assert.deepEqual(recordPlan(null, 4), { start: 4, end: 20 });
  assert.deepEqual(recordPlan(5, 2), { start: 8, end: 16 });
  assert.deepEqual(recordPlan(7.5, 1), { start: 12, end: 16 });
  assert.deepEqual(recordPlan(7, 1), { start: 8, end: 12 });
});

test("keys and pads reach every pad once, and the scenes", () => {
  assert.equal(new Set([...PAD_KEYS, ...SCENE_KEYS]).size, SLOTS + 3);
  assert.deepEqual(fromKey("KeyQ"), { pad: 4 });
  assert.deepEqual(fromKey("KeyC"), { scene: 2 });
  assert.equal(fromKey("Space"), null);
  assert.deepEqual([fromNote(36), fromNote(47), fromNote(48), fromNote(51), fromNote(20)], [{ pad: 0 }, { pad: 11 }, { scene: 0 }, null, null]);
  assert.equal(roundAt(9, 4, 2), 0.625);
  assert.equal(roundAt(3, 4, 2), 0);
});
