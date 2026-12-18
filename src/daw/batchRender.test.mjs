import test from "node:test";
import assert from "node:assert/strict";
import { batchPlan, batchMb, MAX_BATCH } from "./batchRender.js";

const reg = (id, name, at, len) => ({ id, name, at, in: 0, out: len, src: "s", gain: 0, fadeIn: 0, fadeOut: 0 });
const track = (id, name, regions, extra = {}) => ({ id, name, active: 0, playlists: [{ id: "p", name: "Take 1", regions }], ...extra });
const sess = (tracks) => ({ tracks, sources: { s: { id: "s", duration: 100 } } });

test("every clip on a playing take is listed, in order, with a numbered file name", () => {
  const p = batchPlan(sess([track("t1", "Vox", [reg("a", "Verse", 4, 2), reg("b", "Hook", 0, 2)]), track("t2", "Bass", [reg("c", "Line", 1, 2)])]));
  assert.deepEqual(p.clips.map((c) => c.id), ["b", "c", "a"]);
  assert.deepEqual(p.clips.map((c) => c.file), ["01-Vox-Hook.wav", "02-Bass-Line.wav", "03-Vox-Verse.wav"]);
  assert.equal(p.left, 0);
});
test("a muted track is not rendered, and nothing unsafe reaches a file name", () => {
  const p = batchPlan(sess([track("t1", "A/B:C", [reg("a", "x*y?", 0, 1)]), track("t2", "Off", [reg("b", "n", 0, 1)], { mute: true })]));
  assert.equal(p.clips.length, 1);
  assert.equal(p.clips[0].file, "01-A_B_C-x_y.wav");
});
test("the same name twice stays two files", () => {
  const p = batchPlan(sess([track("t1", "T", [reg("a", "Same", 0, 1), reg("b", "Same", 0, 1)])]));
  assert.equal(new Set(p.clips.map((c) => c.file)).size, 2);
});
test("past the limit it says how many were left, and the size counts the tail", () => {
  const regs = Array.from({ length: MAX_BATCH + 3 }, (_, i) => reg("r" + i, "c" + i, i, 1));
  const p = batchPlan(sess([track("t", "T", regs)]));
  assert.equal(p.clips.length, MAX_BATCH); assert.equal(p.left, 3);
  assert.ok(batchMb(batchPlan(sess([track("t", "T", [reg("a", "x", 0, 10)])]))) > 3.5);
});
