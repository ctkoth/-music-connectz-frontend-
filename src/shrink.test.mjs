import test from "node:test";
import assert from "node:assert/strict";
import { fitWithin, isWorth, renamed, savedLine, shrinkPlan, videoBytes, videoTarget } from "./shrink.js";

const MB = 1024 * 1024;
const f = (mb, type, name = "x") => ({ size: mb * MB, type, name });

test("only files worth it are offered, and nothing that would lose what it is", () => {
  assert.ok(shrinkPlan(f(5, "image/jpeg"), "image"));
  assert.equal(shrinkPlan(f(5, "image/gif"), "image"), null);
  assert.equal(shrinkPlan(f(0.2, "image/png"), "image"), null);
  assert.match(shrinkPlan(f(60, "audio/wav"), "audio").says, /master you'll release/);
  assert.equal(shrinkPlan(f(60, "audio/webm;codecs=opus"), "audio"), null);
  assert.ok(shrinkPlan(f(90, "video/mp4"), "video"));
  assert.equal(shrinkPlan(f(3, "video/mp4"), "video"), null);
  assert.equal(shrinkPlan(null, "video"), null);
  assert.equal(shrinkPlan({ ...f(90, "video/mp4"), shrunk: true }, "video"), null);
});

test("a picture is never made larger", () => {
  assert.deepEqual(fitWithin(4000, 3000), { width: 2560, height: 1920 });
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
});

test("1080p means the short side, whichever way the phone was held, with even sides", () => {
  assert.deepEqual([videoTarget(3840, 2160).width, videoTarget(3840, 2160).height], [1920, 1080]);
  assert.deepEqual([videoTarget(2160, 3840).width, videoTarget(2160, 3840).height], [1080, 1920]);
  assert.deepEqual([videoTarget(641, 481).width % 2, videoTarget(641, 481).height % 2], [0, 0]);
  const hd = videoTarget(1920, 1080, 30).bitrate;
  assert.ok(hd > 4e6 && hd < 5.5e6);
  assert.ok(videoTarget(1920, 1080, 60).bitrate < hd * 1.5);
});

test("a minute of phone video comes out far smaller, and one already small is left alone", () => {
  const after = videoBytes(60, videoTarget(3840, 2160, 30).bitrate);
  assert.ok(isWorth(375 * MB, after));
  assert.ok(!isWorth(20 * MB, after));
});

test("the words", () => {
  assert.equal(renamed("My.song.wav", "mp3"), "My.song.mp3");
  assert.equal(savedLine(84 * MB, 11 * MB), "84 MB → 11 MB, 87% smaller");
});
