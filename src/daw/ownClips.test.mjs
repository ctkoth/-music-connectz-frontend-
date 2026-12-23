import test from "node:test";
import assert from "node:assert/strict";
import { listOwnClips, barsFor, fitFrames, isOwn, ownId, MAX_OWN_BARS } from "./ownClips.js";

const pl = (t) => t.playlist;
test("clips are listed in track order with a name that says where they are", () => {
  const s = { tracks: [{ name: "Vox", playlist: { regions: [{ id: "r1", src: "a", in: 0, out: 3, name: "hook" }, { id: "r2", src: "", in: 0, out: 3 }] } }, { name: "Bass", playlist: { regions: [{ id: "r3", src: "b", in: 1, out: 1 }, { id: "r4", src: "b", in: 0, out: 2 }] } }] };
  const l = listOwnClips(s, pl);
  assert.deepEqual(l.map((c) => c.id), ["clip:r1", "clip:r4"]);
  assert.equal(l[0].label, "Vox — hook");
  assert.ok(isOwn(ownId("x")) && !isOwn("kick1"));
});
test("a clip is fitted to the nearest whole number of bars", () => {
  assert.equal(barsFor(2, 120), 1);          // a bar is 2 s at 120
  assert.equal(barsFor(7.2, 120), 4);
  assert.equal(barsFor(0.1, 120), 1);
  assert.equal(barsFor(9999, 120), MAX_OWN_BARS);
});
test("a short clip is followed by silence; a long one is cut, never stretched", () => {
  const short = fitFrames(1000, 0, 1.5, 120);          // 1.5 s into a 2 s bar
  assert.equal(short.total, 2000); assert.equal(short.frames, 1500);
  const long = fitFrames(1000, 2, 9, 120);             // 7 s → 4 bars of 2 s = 8 s... rounds to 4
  assert.equal(long.bars, 4); assert.ok(long.frames <= long.total);
  const cut = fitFrames(1000, 0, 3.4, 120);            // 1.7 bars → 2 bars (4 s), whole clip fits
  assert.equal(cut.frames, 3400);
  const over = fitFrames(1000, 0, 2.9, 120);           // 1.45 bars → 1 bar: cut at 2 s
  assert.equal(over.frames, 2000);
});
