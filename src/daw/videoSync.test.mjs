import test from "node:test";
import assert from "node:assert/strict";
import { cleanOffset, wantedTime, syncAction, DRIFT, frameClock } from "./videoSync.js";

test("the picture follows the playhead, shifted by the offset", () => {
  assert.equal(wantedTime(10, 0, 60), 10);
  assert.equal(wantedTime(10, 4, 60), 6);
  assert.equal(wantedTime(10, -2, 60), 12);
});
test("before the picture begins and after it ends there is nothing to play", () => {
  assert.equal(wantedTime(3, 5, 60), null);
  assert.equal(wantedTime(70, 0, 60), null);
  assert.equal(wantedTime(60, 0, 60), 60);
});
test("a small drift is left alone, a large one is pulled back", () => {
  assert.deepEqual(syncAction({ playhead: 10, offset: 0, duration: 60, current: 10.1, playing: true }), { play: true });
  assert.equal(syncAction({ playhead: 10, offset: 0, duration: 60, current: 10 + DRIFT + 0.1, playing: true }).seek, 10);
});
test("stopped, it parks on the playhead's frame", () => {
  const a = syncAction({ playhead: 12, offset: 0, duration: 60, current: 3, playing: false });
  assert.deepEqual(a, { seek: 12, pause: true });
});
test("before the picture it holds on its first frame", () => {
  const a = syncAction({ playhead: 1, offset: 5, duration: 60, current: 8, playing: true });
  assert.equal(a.pause, true); assert.equal(a.seek, 0);
});
test("offsets are bounded and junk is zero", () => {
  assert.equal(cleanOffset("abc"), 0);
  assert.equal(cleanOffset(99999), 600);
  assert.equal(cleanOffset(1.234), 1.23);
  assert.equal(frameClock(62.4), "1:02.40");
});
