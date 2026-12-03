import { test } from "node:test";
import assert from "node:assert/strict";
import { MASK_RAMP, hiddenSpans, maskAt, maskEvents, stackOrder } from "./overlap.js";
import { cleanSession, newSession } from "./session.js";

const R = (id, at, len, extra = {}) => ({ id, src: "a", at, in: 0, out: len, gain: 0, fadeIn: 0, fadeOut: 0, ...extra });

test("a clip dropped into the middle of another hides that stretch of it", () => {
  const h = hiddenSpans([R("long", 0, 10), R("short", 4, 2)]);
  assert.deepEqual(h, { long: [[4, 6]] });
});

test("the one that starts later is on top, whatever the list order; equal starts go to the later one", () => {
  assert.deepEqual(hiddenSpans([R("short", 4, 2), R("long", 0, 10)]), { long: [[4, 6]] });
  assert.deepEqual(stackOrder([R("b", 3, 1), R("a", 1, 9)]).map((r) => r.id), ["a", "b"]);
  assert.deepEqual(hiddenSpans([R("x", 2, 4), R("y", 2, 4)]), { x: [[2, 6]] });
});

test("the clip underneath keeps playing through the top one's fades, so a crossfade still blends", () => {
  // a crossfade: A fades out over its last second, B starts a second before A ends and fades in over that second
  const h = hiddenSpans([R("A", 0, 5, { fadeOut: 1 }), R("B", 4, 5, { fadeIn: 1 })]);
  assert.deepEqual(h, {});
  // a top clip with fades hides only its fully-up middle
  assert.deepEqual(hiddenSpans([R("long", 0, 10), R("in", 3, 4, { fadeIn: 0.5, fadeOut: 0.5 })]), { long: [[3.5, 6.5]] });
});

test("mix mode hides nothing, and a muted clip hides nothing", () => {
  assert.deepEqual(hiddenSpans([R("long", 0, 10), R("short", 4, 2)], "mix"), {});
  assert.deepEqual(hiddenSpans([R("long", 0, 10), R("short", 4, 2, { mute: true })]), {});
});

test("several clips on top of one merge into one hidden stretch", () => {
  assert.deepEqual(hiddenSpans([R("bed", 0, 20), R("a", 2, 3), R("b", 4, 4), R("c", 12, 2)]).bed, [[2, 8], [12, 14]]);
});

test("the mask ramps over MASK_RAMP at each edge, and its automation starts where playback starts", () => {
  const spans = [[4, 6]];
  assert.equal(maskAt(spans, 3), 1);
  assert.equal(maskAt(spans, 5), 0);
  assert.ok(Math.abs(maskAt(spans, 4 + MASK_RAMP / 2) - 0.5) < 1e-9);
  const e = maskEvents(spans, 0);
  assert.deepEqual(e.events.map((x) => x.v), [1, 0, 0, 1]);
  const mid = maskEvents(spans, 5);
  assert.equal(mid.start, 0);
  assert.deepEqual(mid.events.map((x) => x.t), [6 - MASK_RAMP, 6]);
  assert.deepEqual(maskEvents(spans, 7).events, []);
});

test("a new session hides, a session saved before the setting existed keeps playing both", () => {
  assert.equal(newSession().overlap, "top");
  assert.equal(cleanSession({ ...newSession(), overlap: undefined }).overlap, "mix");
  assert.equal(cleanSession({ ...newSession(), overlap: "top" }).overlap, "top");
  assert.equal(cleanSession({ ...newSession(), overlap: "junk" }).overlap, "mix");
});
