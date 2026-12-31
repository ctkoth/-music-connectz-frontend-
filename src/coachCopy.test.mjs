import { test } from "node:test";
import assert from "node:assert/strict";
import { AUDIO_BPS, FPS, MB, coachVideo, estimate, isWorth, keepWaiting, planSize, readyLine, sizeVerdict, skipReason } from "./coachCopy.js";

test("a phone video becomes a 540p copy that fits the server's one-trip limit", () => {
  const t = coachVideo(1080, 1920, 90, 30);
  assert.deepEqual([t.width, t.height, t.frameRate], [540, 960, FPS]);
  for (const s of [10, 90, 180, 200]) assert.ok(estimate(s, coachVideo(1920, 1080, s).bitrate + AUDIO_BPS) <= 12.1 * MB, String(s));
});
test("a small or slow video is never made larger or faster", () => {
  const t = coachVideo(321, 241, 20, 10);
  assert.deepEqual([t.width % 2, t.height % 2, t.frameRate], [0, 0, 10]);
  assert.ok(t.width <= 322 && t.height <= 242);
  assert.ok(coachVideo(1920, 1080, 3600).bitrate >= 350_000);
});
test("what is already small is sent as it is", () => {
  assert.equal(skipReason({ size: 0 }, true), "empty");
  assert.equal(skipReason({ size: 2 * MB, type: "video/mp4" }, true), "small");
  assert.equal(skipReason({ size: 90 * MB, type: "video/mp4" }, true), "");
  assert.equal(skipReason({ size: 9 * MB, type: "audio/webm;codecs=opus" }, false), "already_small");
  assert.equal(skipReason({ size: 9 * MB, type: "audio/mpeg" }, false), "");
  assert.ok(!isWorth(10 * MB, 8 * MB) && isWorth(100 * MB, 9 * MB) && !isWorth(10, 0));
});
test("Send waits for the copy only while that beats sending the original", () => {
  assert.ok(keepWaiting({ elapsed: 3, done: 0, savedBytes: 200 * MB }));
  assert.ok(!keepWaiting({ elapsed: 16, running: 0, done: 0, savedBytes: 200 * MB }));
  assert.ok(keepWaiting({ elapsed: 33, running: 30, done: 0.3, savedBytes: 200 * MB }));      // 70s left against five minutes of upload
  assert.ok(!keepWaiting({ elapsed: 33, running: 30, done: 0.1, savedBytes: 10 * MB }));      // 270s left against 17s
  assert.ok(keepWaiting({ elapsed: 100, running: 98, done: 0.95, savedBytes: 5 * MB }));
  assert.ok(keepWaiting({ elapsed: 4, running: 0.2, done: 0.05, savedBytes: 6 * MB }));       // slow to load isn't slow to work
});
test("the size limit is on what is sent, so a 309.5MB video with a copy coming is let in", () => {
  const cap = 300 * MB;
  assert.equal(sizeVerdict(309.5 * MB, cap, true), "needs_copy");
  assert.equal(sizeVerdict(309.5 * MB, cap, false), "too_big");
  assert.equal(sizeVerdict(cap, cap, false), "ok");
  assert.equal(sizeVerdict(900 * MB, 0, false), "ok");
  assert.equal(sizeVerdict(5000 * MB, cap, true, 10240 * MB), "needs_copy");   // StatZ: 10GB a file
  assert.equal(sizeVerdict(301 * MB, cap, true, 300 * MB), "too_big");         // Free: 300MB a file
});
test("a plan size reads the way the plan page writes it", () => assert.deepEqual([300, 1024, 10240].map(planSize), ["300MB", "1GB", "10GB"]));
test("the line names both sizes", () => assert.equal(readyLine(214 * MB, 8.4 * MB), "214.0MB → 8.4MB copy for the coach"));
