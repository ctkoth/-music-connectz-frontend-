import test from "node:test";
import assert from "node:assert/strict";
import { barBeat, clipsBetween, nextBoundary, padState, playingAt, press, quantBeats, stopAll, tileChannels } from "./launch.js";

const fam = (p) => (p < 2 ? "drums" : null);

test("a start lands on the next bar line, and a press exactly on one takes it", () => {
  assert.equal(nextBoundary(5.2, 4), 8);
  assert.equal(nextBoundary(8, 4), 8);
  assert.equal(nextBoundary(0, 4), 0);
  assert.equal(nextBoundary(5.2, 0), 5.2);
  assert.equal(quantBeats("beat"), 1);
  assert.equal(quantBeats("nonsense"), 4);
});

test("a press books a start; the pad is queued until the line, then playing", () => {
  const ev = press([], 3, 5.2, 4);
  assert.deepEqual(ev, [{ pad: 3, at: 8, on: true }]);
  assert.equal(padState(ev, 3, 6), "queued");
  assert.equal(padState(ev, 3, 8), "playing");
  assert.equal(padState(ev, 3, 20), "playing");
});

test("pressing a queued pad again cancels it; pressing a playing pad books a stop", () => {
  const queued = press([], 3, 5.2, 4);
  assert.deepEqual(press(queued, 3, 6, 4), []);
  const playing = press([], 3, 0, 4);
  const stopping = press(playing, 3, 9, 4);
  assert.equal(padState(stopping, 3, 10), "stopping");
  assert.equal(padState(stopping, 3, 12), "stopped");
  assert.deepEqual(press(stopping, 3, 10, 4), playing, "pressing during a booked stop keeps it playing");
});

test("a loop replaces the other loop of its family on the same line, and never touches another family", () => {
  let ev = press([], 0, 0, 4, fam);
  ev = press(ev, 2, 0, 4, fam);
  ev = press(ev, 1, 9, 4, fam);
  assert.equal(padState(ev, 0, 11), "stopping");
  assert.equal(playingAt(ev, 0, 12), false);
  assert.equal(playingAt(ev, 1, 12), true);
  assert.equal(playingAt(ev, 2, 12), true, "pad 2 has no family");
});

test("the input list is never changed", () => {
  const ev = Object.freeze([Object.freeze({ pad: 0, at: 0, on: true })]);
  press(ev, 0, 5, 4, fam); press(ev, 1, 5, 4, fam); stopAll(ev, 5, 4);
  assert.equal(ev.length, 1);
});

test("stop all stops what plays on the line and cancels what was only booked", () => {
  let ev = press([], 0, 0, 4);
  ev = press(ev, 1, 0, 4);
  ev = press(ev, 2, 5, 4); // queued for 8
  const out = stopAll(ev, 5, 4);
  assert.equal(playingAt(out, 0, 9), false);
  assert.equal(playingAt(out, 1, 9), false);
  assert.equal(padState(out, 2, 9), "stopped");
  assert.equal(padState(out, 0, 6), "stopping");
});

test("the performance becomes clips measured from the window start", () => {
  let ev = press([], 0, 0, 4);          // on 0
  ev = press(ev, 1, 4, 4);              // on 4
  ev = press(ev, 0, 9, 4);              // off 12
  const clips = clipsBetween(ev, 4, 20);
  assert.deepEqual(clips, [
    { pad: 0, start: 0, end: 8 },       // already playing when recording began
    { pad: 1, start: 0, end: 16 },      // still playing at the end, cut there
  ]);
});

test("a stretch that starts and stops in the window is one clip; a start after the window is none", () => {
  let ev = press([], 0, 4, 4);          // on 4
  ev = press(ev, 0, 13, 4);             // off 16
  assert.deepEqual(clipsBetween(ev, 0, 32), [{ pad: 0, start: 4, end: 16 }]);
  assert.deepEqual(clipsBetween(ev, 0, 4), []);
  assert.deepEqual(clipsBetween([], 0, 8), []);
});

test("bar and beat read the way a musician counts, from 1", () => {
  assert.equal(barBeat(0), "Bar 1 · beat 1");
  assert.equal(barBeat(5.9), "Bar 2 · beat 2");
  assert.equal(barBeat(15.99), "Bar 4 · beat 4");
});

test("a loop tiles end to end without a gap", () => {
  const [a, b] = tileChannels([Float32Array.from([1, 2, 3]), Float32Array.from([4, 5, 6])], 8);
  assert.deepEqual([...a], [1, 2, 3, 1, 2, 3, 1, 2]);
  assert.deepEqual([...b], [4, 5, 6, 4, 5, 6, 4, 5]);
});

import { launchScene } from "./launch.js";
test("a scene launches every pad in its row on one line, and replaces the pad above it in the same column", () => {
  const col = (p) => p % 4;
  let ev = press([], 0, 1.2, 4, col);                        // row 1, column 0 booked for beat 4
  ev = launchScene(ev, [4, 5], 5, 4, col);                   // row 2 launched at beat 5: both start at 8
  const at = ev.filter((e) => e.at === 8);
  assert.deepEqual(at.filter((e) => e.on).map((e) => e.pad).sort(), [4, 5]);
  assert.ok(ev.some((e) => e.pad === 0 && e.at === 8 && !e.on), "pad 0 is replaced by pad 4 (same column)");
  assert.ok(!ev.some((e) => e.pad === 1), "pads outside the scene are untouched");
});
test("pressing a scene again does not stop pads that are already playing", () => {
  let ev = launchScene([], [0, 1], 0, 4, (p) => p % 4);
  const again = launchScene(ev, [0, 1], 8.5, 4, (p) => p % 4);
  assert.deepEqual(again, ev);
});

import { parseFollow, followValue, followTarget, followUp } from "./launch.js";
test("a follow rule is read from its value and junk is no rule", () => {
  assert.deepEqual(parseFollow("next:4"), { action: "next", bars: 4 });
  assert.equal(followValue({ action: "stop", bars: 2 }), "stop:2");
  assert.equal(parseFollow("next:3"), null); assert.equal(parseFollow("jump:4"), null); assert.equal(parseFollow(""), null);
});
test("next goes down the column and wraps; random never picks itself; empty pads are skipped", () => {
  const has = (p) => p !== 4;
  assert.equal(followTarget(0, "next", 4, 12, has), 8);          // pad 4 has no sound
  assert.equal(followTarget(8, "next", 4, 12, has), 0);
  for (let b = 0; b < 20; b++) assert.notEqual(followTarget(1, "random", 4, 12, () => true, b * 4), 1);
  assert.equal(followTarget(1, "random", 4, 12, () => true, 8), followTarget(1, "random", 4, 12, () => true, 8));   // repeatable
  assert.equal(followTarget(2, "next", 4, 4, () => true), null);  // alone in its column
});
test("a rule books its stop and its follower a couple of bars ahead, and only once", () => {
  const rules = { 0: { action: "next", bars: 2 } };
  const ev = [{ pad: 0, at: 0, on: true }];
  const a = followUp(ev, 0, rules, { count: 12 });
  assert.deepEqual(a.slice(1), [{ pad: 0, at: 8, on: false }, { pad: 4, at: 8, on: true }]);
  assert.equal(followUp(a, 0, rules, { count: 12 }), a);          // nothing new: the same list back
  assert.equal(followUp(ev, 0, {}, {}), ev);
});
test("it waits until the end is inside the lookahead", () => {
  const rules = { 0: { action: "stop", bars: 8 } };
  const ev = [{ pad: 0, at: 0, on: true }];
  assert.equal(followUp(ev, 0, rules, {}), ev);                    // ends at beat 32, far past two bars of lookahead
  assert.equal(followUp(ev, 28, rules, {}).length, 2);
});
test("a chain keeps going: the follower's own rule books the next step", () => {
  const rules = { 0: { action: "next", bars: 1 }, 4: { action: "next", bars: 1 } };
  const out = followUp([{ pad: 0, at: 0, on: true }], 0, rules, { count: 8 });
  assert.ok(out.some((e) => e.pad === 4 && e.on && e.at === 4) && out.some((e) => e.pad === 0 && e.on && e.at === 8));
});
test("a pad stopped by the member is not followed", () => {
  const rules = { 0: { action: "next", bars: 2 } };
  const ev = [{ pad: 0, at: 0, on: true }, { pad: 0, at: 4, on: false }];
  assert.equal(followUp(ev, 0, rules, {}), ev);
});
