import test from "node:test";
import assert from "node:assert/strict";
import { ZOOM, cleanZoom, edgePush, fitZoom, follow, pinched, scrollFor, tabsFor } from "./touch.js";
import { joinPieces, mixDown } from "./fileSound.js";
import { bandsAt, BANDS } from "./wave.js";
import { mouthFor } from "./lipsync.js";

test("fit shows the whole video, whatever its length, inside the zoom's range", () => {
  for (const len of [3, 20, 95, 900]) { const z = fitZoom(len, 320); assert.ok(z >= ZOOM.min && z <= ZOOM.max); if (z > ZOOM.min) assert.ok(len * z <= 320); }
  assert.equal(fitZoom(0, 320), 40);
  assert.equal(cleanZoom("junk"), 40);
});
test("a pinch keeps the moment under the fingers where it was", () => {
  const z = pinched(40, 100, 200), time = 7, x = 120;
  assert.equal(z, 80);
  assert.equal(time * z - scrollFor(time, x, z), x);
  assert.equal(pinched(40, 0, 50), 40);
  assert.equal(scrollFor(0, 120, 80), 0);
});
test("the playhead is followed only once it leaves the screen", () => {
  assert.equal(follow(2, 40, 0, 300), null);
  assert.equal(follow(10, 40, 0, 300), 360);
  assert.equal(follow(1, 40, 200, 300), 0);
});
test("dragging pushes the lanes only at an edge", () => {
  assert.equal(edgePush(150, 64, 390), 0);
  assert.ok(edgePush(389, 64, 390) > 0);
  assert.ok(edgePush(66, 64, 390) < 0);
  assert.equal(edgePush(900, 64, 390), 10);
});
test("every clip has its tabs once, and only the ones it has settings for", () => {
  for (const k of ["video", "image", "audio", "text", "wave"]) { const ids = tabsFor(k).map(([id]) => id); assert.equal(new Set(ids).size, ids.length); assert.ok(ids.includes("timing")); }
  assert.deepEqual(tabsFor("audio").map(([id]) => id), ["timing", "sound"]);
  assert.equal(tabsFor("text")[0][0], "words");
  assert.ok(!tabsFor("video").some(([id]) => id === "lip"));
});
test("a video with no sound moves nothing and is not an error", () => {
  const silent = new Map([["a", { state: "ready", silent: true, sound: null, track: null }]]), heard = [{ clip: { id: "1", src: "a" }, media: 1, gain: 1 }];
  assert.deepEqual([...bandsAt("mix", heard, silent)], Array(BANDS).fill(0));
  assert.deepEqual(mouthFor("mix", heard, silent), { open: 0, wide: 0 });
});
test("pieces of sound land where they start, mixed to one", () => {
  assert.deepEqual([...mixDown([Float32Array.of(1, 0), Float32Array.of(0, 1)], 2)], [0.5, 0.5]);
  assert.deepEqual([...joinPieces([{ at: 0, mono: Float32Array.of(1, 1) }, { at: 1, mono: Float32Array.of(2) }], 4, 10)], [1, 1, 0, 0, 2]);
  assert.equal(joinPieces([{ at: 0, mono: new Float32Array(100) }], 10, 2).length, 20);
  assert.deepEqual([...joinPieces([{ at: -0.25, mono: Float32Array.of(9, 1) }], 4, 10)], [1]);
});
